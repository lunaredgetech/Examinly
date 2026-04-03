import { spawn } from 'child_process';
import fs from 'fs';
import path from 'path';
import os from 'os';
import crypto from 'crypto';
import { prisma } from '@/lib/prisma';
import { BackupStatus, BackupType, BackupTrigger } from '@prisma/client';
import { BackupMetadataManager, BackupMetadata, RestorationMetadata } from './backup-metadata';
import {
  deleteObject,
  downloadObjectToFile,
  getObjectDownloadUrl,
  headObject,
  uploadObject,
} from './storage';
const fsPromises = fs.promises;

// Types
export interface BackupConfig {
  host: string;
  port: number;
  username: string;
  password: string;
  database: string;
  backupDir: string;
  retentionDays: number;
}

export interface CreateBackupOptions {
  name?: string;
  description?: string;
  type?: BackupType;
  trigger?: BackupTrigger;
  isCompressed?: boolean;
  userId?: string;
  retentionDays?: number;
}

export interface BackupResult {
  success: boolean;
  backupId?: string;
  filePath?: string;
  fileSize?: bigint;
  duration?: number;
  error?: string;
}

export interface RestoreOptions {
  backupId: string;
  userId?: string;
  createPreRestoreBackup?: boolean;
  dropExisting?: boolean;
}

export interface RestoreResult {
  success: boolean;
  restorationId?: string;
  duration?: number;
  preRestoreBackupId?: string;
  error?: string;
}

export interface BackupStats {
  totalBackups: number;
  totalSize: bigint;
  successRate: number;
  lastBackupAt: Date | null;
  oldestBackup: Date | null;
  byStatus: { status: BackupStatus; count: number }[];
  byType: { type: BackupType; count: number }[];
}

interface BackupStorageInfo {
  isRemote: boolean;
  storageKey: string | null;
  storageUrl: string | null;
  storageProvider: string | null;
  storageBucket: string | null;
}

class BackupService {
  private config: BackupConfig | null = null;
  private metadataManager: BackupMetadataManager;

  constructor() {
    const backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');
    this.metadataManager = new BackupMetadataManager(backupDir);
    this.metadataManager.initialize().catch(console.error);
  }

  private loadConfig(): BackupConfig {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      throw new Error('DATABASE_URL not found in environment variables');
    }

    // Parse PostgreSQL connection string using URL API for more robust parsing
    // Supports formats like:
    // - postgresql://username:password@host:port/database
    // - postgresql://username:password@host:port/database?sslmode=require
    // - postgres://username:password@host/database (default port)
    try {
      const url = new URL(databaseUrl);
      
      if (!url.protocol.startsWith('postgres')) {
        throw new Error('DATABASE_URL must be a PostgreSQL connection string');
      }

      const username = decodeURIComponent(url.username);
      const password = decodeURIComponent(url.password);
      const host = url.hostname;
      const port = url.port ? parseInt(url.port) : 5432; // Default PostgreSQL port
      const database = url.pathname.slice(1); // Remove leading slash

      if (!username || !password || !host || !database) {
        throw new Error('DATABASE_URL is missing required components (username, password, host, or database)');
      }

      return {
        host,
        port,
        username,
        password,
        database,
        backupDir: process.env.BACKUP_DIR || path.join(process.cwd(), 'backups'),
        retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS || '30')
      };
    } catch (error) {
      if (error instanceof TypeError) {
        throw new Error('Invalid DATABASE_URL format. Expected: postgresql://username:password@host:port/database');
      }
      throw error;
    }
  }

  private getConfig(): BackupConfig {
    if (!this.config) {
      this.config = this.loadConfig();
    }
    return this.config;
  }

  private async ensureBackupDirectory(): Promise<string> {
    const { backupDir } = this.getConfig();
    const today = new Date().toISOString().split('T')[0];
    const dailyDir = path.join(backupDir, today);

    await fsPromises.mkdir(dailyDir, { recursive: true });
    return dailyDir;
  }

  private generateFileName(type: BackupType, isCompressed: boolean): string {
    const timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
    const typePrefix = type.toLowerCase();
    const extension = isCompressed ? 'backup' : 'sql';
    return `${typePrefix}-${timestamp}.${extension}`;
  }

  private generateStorageKey(fileName: string, startedAt: Date): string {
    const dateFolder = startedAt.toISOString().split('T')[0];
    return `backups/${dateFolder}/${fileName}`;
  }

  private getStorageInfo(backup: Pick<BackupMetadata, 'filePath' | 'metadata'>): BackupStorageInfo {
    const metadata = backup.metadata || {};
    const storageKey = typeof metadata.storageKey === 'string' ? metadata.storageKey : null;
    const storageUrl = typeof metadata.storageUrl === 'string' ? metadata.storageUrl : null;
    const storageProvider = typeof metadata.storageProvider === 'string' ? metadata.storageProvider : null;
    const storageBucket = typeof metadata.storageBucket === 'string' ? metadata.storageBucket : null;

    return {
      isRemote: !!storageKey,
      storageKey,
      storageUrl,
      storageProvider,
      storageBucket,
    };
  }

  private async createTempBackupPath(fileName: string): Promise<string> {
    const tempDir = path.join(os.tmpdir(), 'examinly-backups');
    await fsPromises.mkdir(tempDir, { recursive: true });
    return path.join(tempDir, fileName);
  }

  private async cleanupTempFile(filePath: string | null | undefined): Promise<void> {
    if (!filePath) return;
    try {
      if (fs.existsSync(filePath)) {
        await fsPromises.unlink(filePath);
      }
    } catch (error) {
      console.warn(`Failed to clean up temp file: ${filePath}`, error);
    }
  }

  private async ensureLocalBackupFile(backup: BackupMetadata): Promise<{ localPath: string; cleanup: boolean }> {
    const storage = this.getStorageInfo(backup);
    if (storage.isRemote && storage.storageKey) {
      const tempPath = await this.createTempBackupPath(backup.filename);
      await downloadObjectToFile(storage.storageKey, tempPath);
      return { localPath: tempPath, cleanup: true };
    }

    return { localPath: backup.filePath, cleanup: false };
  }

  private async calculateChecksum(filePath: string): Promise<string> {
    return new Promise((resolve, reject) => {
      const hash = crypto.createHash('sha256');
      const stream = fs.createReadStream(filePath);
      
      stream.on('data', (data) => hash.update(data));
      stream.on('end', () => resolve(hash.digest('hex')));
      stream.on('error', reject);
    });
  }

  private async getFileSize(filePath: string): Promise<bigint> {
    const stats = await fsPromises.stat(filePath);
    return BigInt(stats.size);
  }

  private async getDatabaseStats(): Promise<{ size: bigint; tableCount: number; recordCount: bigint }> {
    try {
      // Get database size - cast to text to avoid float issues
      const sizeResult = await prisma.$queryRaw<{ size: string }[]>`
        SELECT pg_database_size(current_database())::text as size
      `;
      
      // Get table count
      const tableResult = await prisma.$queryRaw<{ count: string }[]>`
        SELECT COUNT(*)::text as count 
        FROM information_schema.tables 
        WHERE table_schema = 'public' AND table_type = 'BASE TABLE'
      `;

      // Estimate total records
      const recordResult = await prisma.$queryRaw<{ total: string | null }[]>`
        SELECT COALESCE(SUM(n_live_tup), 0)::text as total 
        FROM pg_stat_user_tables
      `;

      return {
        size: BigInt(sizeResult[0]?.size || '0'),
        tableCount: Number(tableResult[0]?.count || '0'),
        recordCount: BigInt(recordResult[0]?.total || '0')
      };
    } catch (error) {
      console.error('Failed to get database stats:', error);
      return { size: BigInt(0), tableCount: 0, recordCount: BigInt(0) };
    }
  }

  async createBackup(options: CreateBackupOptions = {}): Promise<BackupResult> {
    const config = this.getConfig();
    const {
      name,
      description,
      type = BackupType.FULL,
      trigger = BackupTrigger.MANUAL,
      isCompressed = true,
      userId,
      retentionDays = config.retentionDays
    } = options;

    const startTime = Date.now();
    let backupRecord;
    let tempFilePath: string | null = null;

    try {
      // Get database stats before backup
      const dbStats = await this.getDatabaseStats();

      const startedAt = new Date();
      const fileName = this.generateFileName(type, isCompressed);
      const storageKey = this.generateStorageKey(fileName, startedAt);
      tempFilePath = await this.createTempBackupPath(fileName);

      // Calculate expiry date
      const expiresAt = new Date();
      expiresAt.setDate(expiresAt.getDate() + retentionDays);

      // Create backup metadata in JSON
      const backupId = crypto.randomUUID();
      const backupMetadata: BackupMetadata = {
        id: backupId,
        filename: fileName,
        filePath: `storage://pending/${storageKey}`,
        fileSize: BigInt(0), // Will update after backup completes
        status: BackupStatus.IN_PROGRESS,
        type,
        trigger,
        checksum: '', // Will calculate after backup
        databaseSize: dbStats.size,
        tableCount: dbStats.tableCount,
        compressionRatio: 0, // Will calculate after backup
        startedAt,
        completedAt: null,
        error: null,
        metadata: {
          name: name || `${type} Backup - ${new Date().toLocaleString()}`,
          description,
          isCompressed,
          format: isCompressed ? 'custom' : 'plain',
          databaseName: config.database,
          recordCount: dbStats.recordCount,
          storageKey,
        },
        createdBy: userId || null,
        expiresAt
      };

      await this.metadataManager.addBackup(backupMetadata);
      backupRecord = { id: backupId }; // For error handling

      // Build pg_dump command based on backup type
      const pgDumpArgs = this.buildPgDumpArgs(config, tempFilePath, type, isCompressed);

      // Execute backup
      await this.executePgDump(config, pgDumpArgs);

      // Get file stats
      const fileSize = await this.getFileSize(tempFilePath);
      const checksum = await this.calculateChecksum(tempFilePath);
      const uploaded = await uploadObject({
        body: fs.createReadStream(tempFilePath),
        key: storageKey,
        contentType: isCompressed ? 'application/octet-stream' : 'application/sql',
      });
      const duration = Math.round((Date.now() - startTime) / 1000);
      const compressionRatio = dbStats.size > BigInt(0)
        ? Number(((1 - Number(fileSize) / Number(dbStats.size)) * 100).toFixed(2))
        : 0;

      // Update backup metadata with success
      await this.metadataManager.updateBackup(backupId, {
        filePath: uploaded.uri,
        status: BackupStatus.COMPLETED,
        fileSize,
        checksum,
        compressionRatio,
        completedAt: new Date(),
        metadata: {
          ...backupMetadata.metadata,
          storageProvider: uploaded.provider,
          storageBucket: uploaded.bucket,
          storageKey: uploaded.key,
          storageUrl: uploaded.url,
          duration
        }
      });

      // Also sync to database for UI (non-critical)
      try {
        await prisma.databaseBackup.upsert({
          where: { id: backupId },
          create: {
            id: backupId,
            name: backupMetadata.metadata.name,
            description: backupMetadata.metadata.description,
            type,
            trigger,
            status: BackupStatus.COMPLETED,
            fileName,
            filePath: uploaded.uri,
            fileSize,
            checksum,
            isCompressed,
            format: backupMetadata.metadata.format,
            databaseName: config.database,
            databaseSize: dbStats.size,
            tableCount: dbStats.tableCount,
            recordCount: dbStats.recordCount,
            startedAt: backupMetadata.startedAt,
            completedAt: new Date(),
            expiresAt,
            duration,
            createdById: userId,
            metadata: {
              storageProvider: uploaded.provider,
              storageBucket: uploaded.bucket,
              storageKey: uploaded.key,
              storageUrl: uploaded.url,
            }
          },
          update: {
            filePath: uploaded.uri,
            status: BackupStatus.COMPLETED,
            fileSize,
            checksum,
            completedAt: new Date(),
            duration,
            metadata: {
              storageProvider: uploaded.provider,
              storageBucket: uploaded.bucket,
              storageKey: uploaded.key,
              storageUrl: uploaded.url,
            }
          }
        });
      } catch (dbError) {
        console.warn('Failed to sync backup to database (non-critical):', dbError);
      }

      await this.cleanupTempFile(tempFilePath);
      tempFilePath = null;

      return {
        success: true,
        backupId,
        filePath: uploaded.url,
        fileSize,
        duration
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const duration = Math.round((Date.now() - startTime) / 1000);

      if (backupRecord) {
        // Update JSON metadata
        await this.metadataManager.updateBackup(backupRecord.id, {
          status: BackupStatus.FAILED,
          error: errorMessage,
          completedAt: new Date(),
          metadata: {
            duration
          }
        });

        // Also update database (non-critical)
        try {
          await prisma.databaseBackup.update({
            where: { id: backupRecord.id },
            data: {
              status: BackupStatus.FAILED,
              errorMessage,
              completedAt: new Date(),
              duration,
              retryCount: { increment: 1 }
            }
          });
        } catch (dbError) {
          console.warn('Failed to sync backup error to database (non-critical):', dbError);
        }
      }

      return {
        success: false,
        backupId: backupRecord?.id,
        error: errorMessage,
        duration
      };
    } finally {
      await this.cleanupTempFile(tempFilePath);
    }
  }

  private buildPgDumpArgs(
    config: BackupConfig,
    filePath: string,
    type: BackupType,
    isCompressed: boolean
  ): string[] {
    const args = [
      `--host=${config.host}`,
      `--port=${config.port}`,
      `--username=${config.username}`,
      `--dbname=${config.database}`,
      '--no-password',
      `--file=${filePath}`
    ];

    // Add format based on compression
    if (isCompressed) {
      args.push('--format=custom', '--compress=9');
    } else {
      args.push('--format=plain');
    }

    // Add type-specific options
    switch (type) {
      case BackupType.SCHEMA_ONLY:
        args.push('--schema-only');
        break;
      case BackupType.TABLES_ONLY:
        args.push('--data-only');
        break;
      case BackupType.FULL:
      case BackupType.INCREMENTAL:
      default:
        // Full backup - no additional flags needed
        break;
    }

    return args;
  }

  private executePgDump(config: BackupConfig, args: string[]): Promise<void> {
    return new Promise((resolve, reject) => {
      const env = { ...process.env, PGPASSWORD: config.password };

      const child = spawn('pg_dump', args, {
        env,
        shell: true
      });

      let stderr = '';

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        if (code === 0) {
          resolve();
        } else {
          reject(new Error(`pg_dump failed with code ${code}: ${stderr}`));
        }
      });

      child.on('error', (error) => {
        reject(new Error(`Failed to start pg_dump: ${error.message}`));
      });
    });
  }

  async restoreBackup(options: RestoreOptions): Promise<RestoreResult> {
    const { backupId, userId, createPreRestoreBackup = true, dropExisting = false } = options;
    const config = this.getConfig();
    const startTime = Date.now();
    let restorationRecord;
    let preRestoreBackupId: string | undefined;
    let tempRestoreFilePath: string | null = null;

    try {
      // Get backup record from JSON metadata (primary source)
      const backup = await this.metadataManager.getBackupById(backupId);

      if (!backup) {
        throw new Error('Backup not found in metadata');
      }

      if (backup.status !== BackupStatus.COMPLETED) {
        throw new Error('Cannot restore from incomplete or failed backup');
      }

      const localBackupFile = await this.ensureLocalBackupFile(backup);
      tempRestoreFilePath = localBackupFile.cleanup ? localBackupFile.localPath : null;

      // Verify backup file exists
      if (!fs.existsSync(localBackupFile.localPath)) {
        throw new Error(`Backup file not found: ${backup.filePath}`);
      }

      // SAFETY: Verify backup file integrity using checksum
      if (backup.checksum) {
        const currentChecksum = await this.calculateChecksum(localBackupFile.localPath);
        if (currentChecksum !== backup.checksum) {
          throw new Error('Backup file integrity check failed. The file may be corrupted.');
        }
      }

      // SAFETY: Verify backup file size matches
      const currentFileSize = await this.getFileSize(localBackupFile.localPath);
      if (backup.fileSize && currentFileSize !== backup.fileSize) {
        throw new Error(`Backup file size mismatch. Expected ${backup.fileSize} bytes, got ${currentFileSize} bytes. The file may be corrupted.`);
      }

      // SAFETY: Always create pre-restore backup (override user choice for safety)
      // This ensures we can always recover if something goes wrong
      if (createPreRestoreBackup) {
        const preRestoreResult = await this.createBackup({
          name: `Pre-Restore Safety Backup`,
          description: `Automatic backup created before restoring from: ${backup.metadata.name || 'backup'}`,
          trigger: BackupTrigger.PRE_RESTORE,
          userId,
          retentionDays: 90 // Keep safety backups longer
        });

        if (!preRestoreResult.success) {
          throw new Error(`Failed to create safety backup before restoration: ${preRestoreResult.error}. Aborting restore for safety.`);
        }

        preRestoreBackupId = preRestoreResult.backupId;

        // SAFETY: Mark the pre-restore backup as retained so it won't be auto-deleted
        if (preRestoreBackupId) {
          await this.toggleRetention(preRestoreBackupId, true);
        }
      }

      // Create restoration record in JSON metadata
      const restorationId = crypto.randomUUID();
      const restorationMetadata: RestorationMetadata = {
        id: restorationId,
        backupId,
        status: BackupStatus.IN_PROGRESS,
        startedAt: new Date(),
        completedAt: null,
        error: null,
        restoredBy: userId || null,
        safetyBackupId: preRestoreBackupId || null,
        metadata: { dropExisting }
      };

      await this.metadataManager.addRestoration(restorationMetadata);
      restorationRecord = { id: restorationId };

      // Execute restoration
      await this.executePgRestore(config, localBackupFile.localPath, backup.metadata.isCompressed, dropExisting);

      const duration = Math.round((Date.now() - startTime) / 1000);

      // Update restoration metadata with success
      await this.metadataManager.updateRestoration(restorationId, {
        status: BackupStatus.COMPLETED,
        completedAt: new Date(),
        metadata: { ...restorationMetadata.metadata, duration }
      });

      // Also sync to database (non-critical)
      try {
        await prisma.backupRestoration.upsert({
          where: { id: restorationId },
          create: {
            id: restorationId,
            backupId,
            status: BackupStatus.COMPLETED,
            dropExisting,
            startedAt: restorationMetadata.startedAt,
            completedAt: new Date(),
            duration,
            preRestoreBackupId,
            restoredById: userId
          },
          update: {
            status: BackupStatus.COMPLETED,
            completedAt: new Date(),
            duration
          }
        });
      } catch (dbError) {
        console.warn('Failed to sync restoration to database (non-critical):', dbError);
      }

      return {
        success: true,
        restorationId,
        duration,
        preRestoreBackupId
      };

    } catch (error) {
      const errorMessage = error instanceof Error ? error.message : 'Unknown error';
      const duration = Math.round((Date.now() - startTime) / 1000);

      if (restorationRecord) {
        // Update JSON metadata
        await this.metadataManager.updateRestoration(restorationRecord.id, {
          status: BackupStatus.FAILED,
          error: errorMessage,
          completedAt: new Date(),
          metadata: { duration }
        });

        // Also update database (non-critical)
        try {
          await prisma.backupRestoration.update({
            where: { id: restorationRecord.id },
            data: {
              status: BackupStatus.FAILED,
              errorMessage,
              completedAt: new Date(),
              duration
            }
          });
        } catch (dbError) {
          console.warn('Failed to sync restoration error to database (non-critical):', dbError);
        }
      }

      return {
        success: false,
        restorationId: restorationRecord?.id,
        error: errorMessage,
        duration,
        preRestoreBackupId
      };
    } finally {
      await this.cleanupTempFile(tempRestoreFilePath);
    }
  }

  private executePgRestore(
    config: BackupConfig,
    filePath: string,
    isCompressed: boolean,
    dropExisting: boolean
  ): Promise<void> {
    return new Promise((resolve, reject) => {
      const env = { ...process.env, PGPASSWORD: config.password };

      let command: string;
      let args: string[];

      if (isCompressed || filePath.endsWith('.backup') || filePath.endsWith('.dump')) {
        // Use pg_restore for custom format
        args = [
          `--host=${config.host}`,
          `--port=${config.port}`,
          `--username=${config.username}`,
          `--dbname=${config.database}`,
          '--no-password',
          '--verbose'
        ];

        if (dropExisting) {
          args.push('--clean');
        }

        args.push(filePath);
        command = 'pg_restore';
      } else {
        // Use psql for plain SQL
        args = [
          `--host=${config.host}`,
          `--port=${config.port}`,
          `--username=${config.username}`,
          `--dbname=${config.database}`,
          '--no-password',
          `--file=${filePath}`
        ];
        command = 'psql';
      }

      const child = spawn(command, args, {
        env,
        shell: true
      });

      let stderr = '';

      child.stderr?.on('data', (data) => {
        stderr += data.toString();
      });

      child.on('close', (code) => {
        // pg_restore returns non-zero for warnings too, so we check if it's a real error
        if (code === 0 || (command === 'pg_restore' && code === 1 && !stderr.includes('error'))) {
          resolve();
        } else {
          reject(new Error(`${command} failed with code ${code}: ${stderr}`));
        }
      });

      child.on('error', (error) => {
        reject(new Error(`Failed to start ${command}: ${error.message}`));
      });
    });
  }

  async listBackups(options: {
    page?: number;
    pageSize?: number;
    status?: BackupStatus;
    type?: BackupType;
    trigger?: BackupTrigger;
    search?: string;
    sortBy?: 'createdAt' | 'fileSize' | 'name';
    sortOrder?: 'asc' | 'desc';
  } = {}): Promise<{
    backups: Array<{
      id: string;
      name: string;
      description: string | null;
      type: BackupType;
      trigger: BackupTrigger;
      status: BackupStatus;
      fileName: string;
      filePath: string;
      fileSize: bigint | null;
      checksum: string | null;
      isCompressed: boolean;
      format: string;
      databaseName: string;
      databaseSize: bigint | null;
      tableCount: number | null;
      recordCount: bigint | null;
      startedAt: Date | null;
      completedAt: Date | null;
      duration: number | null;
      errorMessage: string | null;
      expiresAt: Date | null;
      isRetained: boolean;
      createdAt: Date;
      createdBy: { name: string | null; email: string | null } | null;
    }>;
    total: number;
    page: number;
    pageSize: number;
    totalPages: number;
  }> {
    const {
      page = 1,
      pageSize = 10,
      status,
      type,
      trigger,
      search,
      sortBy = 'createdAt',
      sortOrder = 'desc'
    } = options;

    // Get all backups from JSON metadata
    let allBackups = await this.metadataManager.getAllBackups();

    // Apply filters
    if (status) {
      allBackups = allBackups.filter(b => b.status === status);
    }
    if (type) {
      allBackups = allBackups.filter(b => b.type === type);
    }
    if (trigger) {
      allBackups = allBackups.filter(b => b.trigger === trigger);
    }
    if (search) {
      const searchLower = search.toLowerCase();
      allBackups = allBackups.filter(b =>
        b.metadata.name?.toLowerCase().includes(searchLower) ||
        b.metadata.description?.toLowerCase().includes(searchLower) ||
        b.filename.toLowerCase().includes(searchLower)
      );
    }

    // Sort
    allBackups.sort((a, b) => {
      let comparison = 0;
      if (sortBy === 'fileSize') {
        comparison = Number(a.fileSize) - Number(b.fileSize);
      } else if (sortBy === 'name') {
        comparison = (a.metadata.name || '').localeCompare(b.metadata.name || '');
      } else { // createdAt
        comparison = new Date(a.startedAt).getTime() - new Date(b.startedAt).getTime();
      }
      return sortOrder === 'desc' ? -comparison : comparison;
    });

    // Paginate
    const total = allBackups.length;
    const start = (page - 1) * pageSize;
    const paginatedBackups = allBackups.slice(start, start + pageSize);

    // Transform to expected format
    const backups = paginatedBackups.map(b => ({
      id: b.id,
      name: b.metadata.name || 'Unnamed Backup',
      description: b.metadata.description || null,
      type: b.type,
      trigger: b.trigger,
      status: b.status,
      fileName: b.filename,
      filePath: b.filePath,
      fileSize: b.fileSize,
      checksum: b.checksum || null,
      isCompressed: b.metadata.isCompressed || false,
      format: b.metadata.format || 'custom',
      databaseName: b.metadata.databaseName || '',
      databaseSize: b.databaseSize,
      tableCount: b.tableCount,
      recordCount: BigInt(b.metadata.recordCount || 0),
      startedAt: b.startedAt,
      completedAt: b.completedAt,
      duration: b.metadata.duration || null,
      errorMessage: b.error,
      expiresAt: b.expiresAt,
      isRetained: !b.expiresAt,
      createdAt: b.startedAt,
      createdBy: null // We don't store user details in JSON, could be enhanced
    }));

    return {
      backups,
      total,
      page,
      pageSize,
      totalPages: Math.ceil(total / pageSize)
    };
  }

  async getBackup(id: string) {
    const backup = await this.metadataManager.getBackupById(id);
    if (!backup) {
      return null;
    }

    const dbBackup = await prisma.databaseBackup.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { name: true, email: true }
        },
        restorations: {
          include: {
            restoredBy: {
              select: { name: true, email: true }
            }
          },
          orderBy: { createdAt: 'desc' }
        }
      }
    });

    const storage = this.getStorageInfo(backup);

    return {
      id: backup.id,
      name: backup.metadata.name || dbBackup?.name || 'Unnamed Backup',
      description: backup.metadata.description || dbBackup?.description || null,
      type: backup.type,
      trigger: backup.trigger,
      status: backup.status,
      fileName: backup.filename,
      filePath: backup.filePath,
      fileSize: backup.fileSize,
      checksum: backup.checksum || null,
      isCompressed: backup.metadata.isCompressed || false,
      format: backup.metadata.format || 'custom',
      databaseName: backup.metadata.databaseName || '',
      databaseSize: backup.databaseSize,
      tableCount: backup.tableCount,
      recordCount: BigInt(backup.metadata.recordCount || 0),
      startedAt: backup.startedAt,
      completedAt: backup.completedAt,
      duration: backup.metadata.duration || null,
      errorMessage: backup.error,
      expiresAt: backup.expiresAt,
      isRetained: !backup.expiresAt,
      createdAt: backup.startedAt,
      createdBy: dbBackup?.createdBy || null,
      restorations: dbBackup?.restorations || [],
      storageProvider: storage.storageProvider,
      storageBucket: storage.storageBucket,
      storageKey: storage.storageKey,
      storageUrl: storage.storageUrl,
    };
  }

  /**
   * Verify backup file integrity without restoring
   * Returns detailed information about backup health
   */
  async verifyBackup(id: string): Promise<{
    isValid: boolean;
    fileExists: boolean;
    checksumValid: boolean | null;
    fileSizeValid: boolean | null;
    errors: string[];
    warnings: string[];
  }> {
    const errors: string[] = [];
    const warnings: string[] = [];

    // Get backup from JSON metadata
    const backup = await this.metadataManager.getBackupById(id);

    if (!backup) {
      return {
        isValid: false,
        fileExists: false,
        checksumValid: null,
        fileSizeValid: null,
        errors: ['Backup record not found in metadata'],
        warnings: []
      };
    }

    const storage = this.getStorageInfo(backup);
    let fileExists = false;
    let fileSizeValid: boolean | null = null;
    let checksumValid: boolean | null = null;
    let tempPath: string | null = null;

    try {
      if (storage.isRemote && storage.storageKey) {
        const remoteHead = await headObject(storage.storageKey);
        fileExists = true;

        if (backup.fileSize) {
          fileSizeValid = remoteHead.size === backup.fileSize;
          if (!fileSizeValid) {
            errors.push(`File size mismatch: expected ${backup.fileSize} bytes, got ${remoteHead.size} bytes`);
          }
        } else {
          warnings.push('No file size recorded for comparison');
        }

        if (backup.checksum) {
          tempPath = await this.createTempBackupPath(backup.filename);
          await downloadObjectToFile(storage.storageKey, tempPath);
          const currentChecksum = await this.calculateChecksum(tempPath);
          checksumValid = currentChecksum === backup.checksum;
          if (!checksumValid) {
            errors.push('Checksum mismatch: file may be corrupted');
          }
        } else {
          warnings.push('No checksum recorded for verification');
        }
      } else {
        fileExists = fs.existsSync(backup.filePath);
        if (!fileExists) {
          errors.push(`Backup file not found at: ${backup.filePath}`);
          return {
            isValid: false,
            fileExists: false,
            checksumValid: null,
            fileSizeValid: null,
            errors,
            warnings
          };
        }

        const currentSize = await this.getFileSize(backup.filePath);
        if (backup.fileSize) {
          fileSizeValid = currentSize === backup.fileSize;
          if (!fileSizeValid) {
            errors.push(`File size mismatch: expected ${backup.fileSize} bytes, got ${currentSize} bytes`);
          }
        } else {
          warnings.push('No file size recorded for comparison');
        }

        if (backup.checksum) {
          const currentChecksum = await this.calculateChecksum(backup.filePath);
          checksumValid = currentChecksum === backup.checksum;
          if (!checksumValid) {
            errors.push('Checksum mismatch: file may be corrupted');
          }
        } else {
          warnings.push('No checksum recorded for verification');
        }
      }
    } catch (error) {
      errors.push(`Failed to verify backup: ${error instanceof Error ? error.message : 'Unknown error'}`);
    } finally {
      await this.cleanupTempFile(tempPath);
    }

    // Check backup age
    const ageInDays = Math.floor((Date.now() - backup.startedAt.getTime()) / (1000 * 60 * 60 * 24));
    if (ageInDays > 30) {
      warnings.push(`Backup is ${ageInDays} days old. Consider creating a fresh backup.`);
    }

    return {
      isValid: errors.length === 0,
      fileExists,
      checksumValid,
      fileSizeValid,
      errors,
      warnings
    };
  }

  async deleteBackup(id: string): Promise<{ success: boolean; error?: string }> {
    try {
      const backup = await this.metadataManager.getBackupById(id);

      if (!backup) {
        return { success: false, error: 'Backup not found' };
      }

      if (!backup.expiresAt) {
        return { success: false, error: 'Cannot delete retained backup. Remove retention first.' };
      }

      const storage = this.getStorageInfo(backup);

      if (storage.isRemote && storage.storageKey) {
        await deleteObject(storage.storageKey);
      } else if (fs.existsSync(backup.filePath)) {
        await fsPromises.unlink(backup.filePath);
      }

      await this.metadataManager.deleteBackup(id);

      // Update status to deleted (soft delete)
      await prisma.databaseBackup.update({
        where: { id },
        data: { status: BackupStatus.DELETED }
      });

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async toggleRetention(id: string, isRetained: boolean): Promise<{ success: boolean; error?: string }> {
    try {
      // Update JSON metadata
      await this.metadataManager.updateBackup(id, {
        expiresAt: isRetained ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
      });

      // Also update database (non-critical)
      try {
        await prisma.databaseBackup.update({
          where: { id },
          data: {
            isRetained,
            expiresAt: isRetained ? null : new Date(Date.now() + 30 * 24 * 60 * 60 * 1000)
          }
        });
      } catch (dbError) {
        console.warn('Failed to sync retention toggle to database (non-critical):', dbError);
      }

      return { success: true };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error'
      };
    }
  }

  async getBackupStats(): Promise<BackupStats> {
    // Get stats from JSON metadata (primary source)
    const stats = await this.metadataManager.getStats();
    const allBackups = await this.metadataManager.getAllBackups();
    
    // Calculate stats by status
    const byStatus = Object.values(BackupStatus).map(status => ({
      status,
      count: allBackups.filter(b => b.status === status).length
    })).filter(s => s.count > 0);

    // Calculate stats by type
    const byType = Object.values(BackupType).map(type => ({
      type,
      count: allBackups.filter(b => b.type === type).length
    })).filter(t => t.count > 0);

    return {
      totalBackups: stats.totalBackups,
      totalSize: stats.totalSize,
      successRate: stats.totalBackups > 0 ? (stats.successfulBackups / stats.totalBackups) * 100 : 0,
      lastBackupAt: stats.newestBackup,
      oldestBackup: stats.oldestBackup,
      byStatus,
      byType
    };
  }

  async cleanupExpiredBackups(): Promise<{ deleted: number; freedSpace: bigint }> {
    // Get expired backups from JSON metadata
    const expiredBackups = await this.metadataManager.getExpiredBackups();

    let deleted = 0;
    let freedSpace = BigInt(0);

    for (const backup of expiredBackups) {
      const storage = this.getStorageInfo(backup);

      try {
        if (storage.isRemote && storage.storageKey) {
          await deleteObject(storage.storageKey);
          freedSpace += backup.fileSize || BigInt(0);
        } else if (fs.existsSync(backup.filePath)) {
          await fsPromises.unlink(backup.filePath);
          freedSpace += backup.fileSize || BigInt(0);
        }
      } catch (error) {
        console.error(`Failed to delete backup file: ${backup.filePath}`, error);
      }

      // Remove from JSON metadata
      await this.metadataManager.deleteBackup(backup.id);

      // Also remove from database (non-critical)
      try {
        await prisma.databaseBackup.update({
          where: { id: backup.id },
          data: { status: BackupStatus.DELETED }
        });
      } catch (dbError) {
        console.warn(`Failed to sync backup deletion to database (non-critical):`, dbError);
      }

      deleted++;
    }

    return { deleted, freedSpace };
  }

  // Schedules management
  async listSchedules() {
    return prisma.backupSchedule.findMany({
      include: {
        createdBy: {
          select: { name: true, email: true }
        }
      },
      orderBy: { createdAt: 'desc' }
    });
  }

  async createSchedule(data: {
    name: string;
    cronExpression: string;
    timezone?: string;
    backupType?: BackupType;
    isCompressed?: boolean;
    retentionDays?: number;
    maxBackups?: number;
    userId?: string;
  }) {
    return prisma.backupSchedule.create({
      data: {
        name: data.name,
        cronExpression: data.cronExpression,
        timezone: data.timezone || 'Africa/Nairobi',
        backupType: data.backupType || BackupType.FULL,
        isCompressed: data.isCompressed ?? true,
        retentionDays: data.retentionDays || 30,
        maxBackups: data.maxBackups,
        createdById: data.userId
      }
    });
  }

  async updateSchedule(id: string, data: {
    name?: string;
    cronExpression?: string;
    timezone?: string;
    backupType?: BackupType;
    isCompressed?: boolean;
    retentionDays?: number;
    maxBackups?: number;
    isEnabled?: boolean;
  }) {
    return prisma.backupSchedule.update({
      where: { id },
      data
    });
  }

  async deleteSchedule(id: string) {
    return prisma.backupSchedule.delete({
      where: { id }
    });
  }

  async getSchedule(id: string) {
    return prisma.backupSchedule.findUnique({
      where: { id },
      include: {
        createdBy: {
          select: { name: true, email: true }
        }
      }
    });
  }

  async executeScheduledBackup(scheduleId: string): Promise<BackupResult> {
    const schedule = await prisma.backupSchedule.findUnique({
      where: { id: scheduleId }
    });

    if (!schedule) {
      return { success: false, error: 'Schedule not found' };
    }

    const result = await this.createBackup({
      name: `Scheduled: ${schedule.name}`,
      description: `Automated backup from schedule: ${schedule.name}`,
      type: schedule.backupType,
      trigger: BackupTrigger.SCHEDULED,
      isCompressed: schedule.isCompressed,
      retentionDays: schedule.retentionDays
    });

    // Update schedule stats
    await prisma.backupSchedule.update({
      where: { id: scheduleId },
      data: {
        lastRunAt: new Date(),
        lastStatus: result.success ? BackupStatus.COMPLETED : BackupStatus.FAILED,
        ...(result.success
          ? { successCount: { increment: 1 } }
          : { failureCount: { increment: 1 } }
        )
      }
    });

    // Clean up old backups if maxBackups is set
    if (schedule.maxBackups) {
      await this.enforceMaxBackupsLimit(schedule.maxBackups);
    }

    return result;
  }

  private async enforceMaxBackupsLimit(maxBackups: number): Promise<void> {
    const backupsToDelete = await prisma.databaseBackup.findMany({
      where: {
        trigger: BackupTrigger.SCHEDULED,
        status: BackupStatus.COMPLETED,
        isRetained: false
      },
      orderBy: { createdAt: 'desc' },
      skip: maxBackups
    });

    for (const backup of backupsToDelete) {
      await this.deleteBackup(backup.id);
    }
  }

  async getBackupDownloadUrl(id: string): Promise<{ success: boolean; url?: string; error?: string }> {
    try {
      const backup = await this.metadataManager.getBackupById(id);
      if (!backup) {
        return { success: false, error: 'Backup not found' };
      }

      if (backup.status !== BackupStatus.COMPLETED) {
        return { success: false, error: 'Only completed backups can be downloaded' };
      }

      const storage = this.getStorageInfo(backup);
      if (storage.isRemote && storage.storageKey) {
        const url = await getObjectDownloadUrl(storage.storageKey, {
          fileName: backup.filename,
        });
        return { success: true, url };
      }

      return { success: false, error: 'This backup is stored locally and has no remote download URL' };
    } catch (error) {
      return {
        success: false,
        error: error instanceof Error ? error.message : 'Unknown error',
      };
    }
  }
}

// Export singleton instance
export const backupService = new BackupService();
