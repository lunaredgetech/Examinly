import { promises as fs } from 'fs';
import path from 'path';
import { BackupStatus, BackupType, BackupTrigger } from '@prisma/client';

export interface BackupMetadata {
  id: string;
  filename: string;
  filePath: string;
  fileSize: bigint;
  status: BackupStatus;
  type: BackupType;
  trigger: BackupTrigger;
  checksum: string;
  databaseSize: bigint;
  tableCount: number;
  compressionRatio: number;
  startedAt: Date;
  completedAt: Date | null;
  error: string | null;
  metadata: Record<string, any>;
  createdBy: string | null;
  expiresAt: Date | null;
}

export interface RestorationMetadata {
  id: string;
  backupId: string;
  status: BackupStatus;
  startedAt: Date;
  completedAt: Date | null;
  error: string | null;
  restoredBy: string | null;
  safetyBackupId: string | null;
  metadata: Record<string, any>;
}

export interface ScheduleMetadata {
  id: string;
  name: string;
  cronExpression: string;
  enabled: boolean;
  retentionDays: number;
  type: BackupType;
  lastRunAt: Date | null;
  nextRunAt: Date | null;
  createdAt: Date;
  updatedAt: Date;
}

export interface BackupMetadataStore {
  backups: BackupMetadata[];
  restorations: RestorationMetadata[];
  schedules: ScheduleMetadata[];
  version: string;
  lastUpdated: Date;
}

export class BackupMetadataManager {
  private metadataFilePath: string;
  private backupDir: string;

  constructor(backupDir: string = path.join(process.cwd(), 'backups')) {
    this.backupDir = backupDir;
    this.metadataFilePath = path.join(backupDir, 'metadata.json');
  }

  /**
   * Initialize metadata file if it doesn't exist
   */
  async initialize(): Promise<void> {
    try {
      await fs.access(this.metadataFilePath);
    } catch {
      // File doesn't exist, create it
      const initialData: BackupMetadataStore = {
        backups: [],
        restorations: [],
        schedules: [],
        version: '1.0.0',
        lastUpdated: new Date(),
      };
      await this.saveMetadata(initialData);
    }
  }

  /**
   * Read metadata from JSON file
   */
  private async readMetadata(): Promise<BackupMetadataStore> {
    try {
      const data = await fs.readFile(this.metadataFilePath, 'utf-8');
      const parsed = JSON.parse(data, (key, value) => {
        // Convert ISO date strings back to Date objects
        if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
          return new Date(value);
        }
        // Convert string bigints back to BigInt
        if (typeof value === 'string' && /^bigint:/.test(value)) {
          return BigInt(value.replace('bigint:', ''));
        }
        return value;
      });
      return parsed;
    } catch (error) {
      console.error('Error reading metadata:', error);
      // Return empty metadata if file is corrupted
      return {
        backups: [],
        restorations: [],
        schedules: [],
        version: '1.0.0',
        lastUpdated: new Date(),
      };
    }
  }

  /**
   * Save metadata to JSON file
   */
  private async saveMetadata(data: BackupMetadataStore): Promise<void> {
    data.lastUpdated = new Date();
    const json = JSON.stringify(data, (key, value) => {
      // Convert BigInt to string with prefix
      if (typeof value === 'bigint') {
        return `bigint:${value.toString()}`;
      }
      return value;
    }, 2);
    
    // Atomic write using temporary file
    const tempPath = `${this.metadataFilePath}.tmp`;
    await fs.writeFile(tempPath, json, 'utf-8');
    await fs.rename(tempPath, this.metadataFilePath);
  }

  // ==================== BACKUP OPERATIONS ====================

  /**
   * Add a new backup record
   */
  async addBackup(backup: BackupMetadata): Promise<void> {
    const metadata = await this.readMetadata();
    metadata.backups.push(backup);
    await this.saveMetadata(metadata);
  }

  /**
   * Get all backups
   */
  async getAllBackups(): Promise<BackupMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.backups;
  }

  /**
   * Get backup by ID
   */
  async getBackupById(id: string): Promise<BackupMetadata | null> {
    const metadata = await this.readMetadata();
    return metadata.backups.find(b => b.id === id) || null;
  }

  /**
   * Update backup record
   */
  async updateBackup(id: string, updates: Partial<BackupMetadata>): Promise<void> {
    const metadata = await this.readMetadata();
    const index = metadata.backups.findIndex(b => b.id === id);
    if (index !== -1) {
      metadata.backups[index] = { ...metadata.backups[index], ...updates };
      await this.saveMetadata(metadata);
    }
  }

  /**
   * Delete backup record
   */
  async deleteBackup(id: string): Promise<void> {
    const metadata = await this.readMetadata();
    metadata.backups = metadata.backups.filter(b => b.id !== id);
    await this.saveMetadata(metadata);
  }

  /**
   * Get backups by status
   */
  async getBackupsByStatus(status: BackupStatus): Promise<BackupMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.backups.filter(b => b.status === status);
  }

  /**
   * Get expired backups
   */
  async getExpiredBackups(): Promise<BackupMetadata[]> {
    const metadata = await this.readMetadata();
    const now = new Date();
    return metadata.backups.filter(b => b.expiresAt && b.expiresAt < now);
  }

  // ==================== RESTORATION OPERATIONS ====================

  /**
   * Add a new restoration record
   */
  async addRestoration(restoration: RestorationMetadata): Promise<void> {
    const metadata = await this.readMetadata();
    metadata.restorations.push(restoration);
    await this.saveMetadata(metadata);
  }

  /**
   * Get all restorations
   */
  async getAllRestorations(): Promise<RestorationMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.restorations;
  }

  /**
   * Get restoration by ID
   */
  async getRestorationById(id: string): Promise<RestorationMetadata | null> {
    const metadata = await this.readMetadata();
    return metadata.restorations.find(r => r.id === id) || null;
  }

  /**
   * Update restoration record
   */
  async updateRestoration(id: string, updates: Partial<RestorationMetadata>): Promise<void> {
    const metadata = await this.readMetadata();
    const index = metadata.restorations.findIndex(r => r.id === id);
    if (index !== -1) {
      metadata.restorations[index] = { ...metadata.restorations[index], ...updates };
      await this.saveMetadata(metadata);
    }
  }

  /**
   * Get restorations by backup ID
   */
  async getRestorationsByBackupId(backupId: string): Promise<RestorationMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.restorations.filter(r => r.backupId === backupId);
  }

  // ==================== SCHEDULE OPERATIONS ====================

  /**
   * Add a new schedule
   */
  async addSchedule(schedule: ScheduleMetadata): Promise<void> {
    const metadata = await this.readMetadata();
    metadata.schedules.push(schedule);
    await this.saveMetadata(metadata);
  }

  /**
   * Get all schedules
   */
  async getAllSchedules(): Promise<ScheduleMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.schedules;
  }

  /**
   * Get schedule by ID
   */
  async getScheduleById(id: string): Promise<ScheduleMetadata | null> {
    const metadata = await this.readMetadata();
    return metadata.schedules.find(s => s.id === id) || null;
  }

  /**
   * Update schedule
   */
  async updateSchedule(id: string, updates: Partial<ScheduleMetadata>): Promise<void> {
    const metadata = await this.readMetadata();
    const index = metadata.schedules.findIndex(s => s.id === id);
    if (index !== -1) {
      metadata.schedules[index] = { ...metadata.schedules[index], ...updates };
      await this.saveMetadata(metadata);
    }
  }

  /**
   * Delete schedule
   */
  async deleteSchedule(id: string): Promise<void> {
    const metadata = await this.readMetadata();
    metadata.schedules = metadata.schedules.filter(s => s.id !== id);
    await this.saveMetadata(metadata);
  }

  /**
   * Get enabled schedules
   */
  async getEnabledSchedules(): Promise<ScheduleMetadata[]> {
    const metadata = await this.readMetadata();
    return metadata.schedules.filter(s => s.enabled);
  }

  // ==================== STATISTICS ====================

  /**
   * Get backup statistics
   */
  async getStats(): Promise<{
    totalBackups: number;
    totalSize: bigint;
    successfulBackups: number;
    failedBackups: number;
    averageSize: bigint;
    oldestBackup: Date | null;
    newestBackup: Date | null;
  }> {
    const metadata = await this.readMetadata();
    const backups = metadata.backups;

    const totalSize = backups.reduce((sum, b) => sum + b.fileSize, BigInt(0));
    const successfulBackups = backups.filter(b => b.status === 'COMPLETED').length;
    const failedBackups = backups.filter(b => b.status === 'FAILED').length;

    const dates = backups
      .filter(b => b.completedAt)
      .map(b => b.completedAt as Date)
      .sort((a, b) => a.getTime() - b.getTime());

    return {
      totalBackups: backups.length,
      totalSize,
      successfulBackups,
      failedBackups,
      averageSize: backups.length > 0 ? totalSize / BigInt(backups.length) : BigInt(0),
      oldestBackup: dates.length > 0 ? dates[0] : null,
      newestBackup: dates.length > 0 ? dates[dates.length - 1] : null,
    };
  }

  /**
   * Export all metadata (for backup)
   */
  async exportMetadata(): Promise<BackupMetadataStore> {
    return await this.readMetadata();
  }

  /**
   * Import metadata (for restore)
   */
  async importMetadata(data: BackupMetadataStore): Promise<void> {
    await this.saveMetadata(data);
  }
}
