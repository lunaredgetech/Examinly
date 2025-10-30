#!/usr/bin/env node

const { execSync, spawn } = require('child_process');
const fs = require('fs');
const path = require('path');
const { createInterface } = require('readline');

// Load environment variables
require('dotenv').config();

class DatabaseBackup {
  constructor() {
    this.config = this.loadConfig();
    this.timestamp = new Date().toISOString().replace(/[:.]/g, '-').slice(0, -5);
  }

  loadConfig() {
    const databaseUrl = process.env.DATABASE_URL;

    if (!databaseUrl) {
      console.error('❌ DATABASE_URL not found in environment variables');
      process.exit(1);
    }

    // Parse PostgreSQL connection string
    // Format: postgresql://username:password@host:port/database
    const urlMatch = databaseUrl.match(/postgresql:\/\/([^:]+):([^@]+)@([^:]+):(\d+)\/(.+)/);

    if (!urlMatch) {
      console.error('❌ Invalid DATABASE_URL format. Expected: postgresql://username:password@host:port/database');
      process.exit(1);
    }

    const [, username, password, host, port, database] = urlMatch;

    return {
      host,
      port: parseInt(port),
      username,
      password,
      database,
      backupDir: process.env.BACKUP_DIR || path.join(process.cwd(), 'backups'),
      retentionDays: parseInt(process.env.BACKUP_RETENTION_DAYS) || 30
    };
  }

  createBackupDirectory() {
    const { backupDir } = this.config;

    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
      console.log(`📁 Created backup directory: ${backupDir}`);
    }

    // Create subdirectories for organization
    const today = new Date().toISOString().split('T')[0]; // YYYY-MM-DD
    this.dailyBackupDir = path.join(backupDir, today);

    if (!fs.existsSync(this.dailyBackupDir)) {
      fs.mkdirSync(this.dailyBackupDir, { recursive: true });
    }
  }

  async createBackup(customPath = null) {
    const { host, port, username, password, database } = this.config;
    const backupPath = customPath || path.join(this.dailyBackupDir, `backup-${this.timestamp}.sql`);

    console.log(`🚀 Starting database backup...`);
    console.log(`📊 Database: ${database}`);
    console.log(`🎯 Target: ${backupPath}`);

    try {
      // Set PGPASSWORD environment variable for pg_dump
      const env = { ...process.env, PGPASSWORD: password };

      // Build pg_dump command
      const pgDumpCommand = [
        'pg_dump',
        `--host=${host}`,
        `--port=${port}`,
        `--username=${username}`,
        `--dbname=${database}`,
        `--no-password`,
        `--format=custom`, // Use custom format for better compression
        `--compress=9`, // Maximum compression
        `--verbose`,
        `--file=${backupPath}`
      ];

      console.log(`⚡ Executing: pg_dump ${pgDumpCommand.slice(1).join(' ')}`);

      // Execute pg_dump
      const child = spawn('pg_dump', pgDumpCommand.slice(1), {
        env,
        stdio: 'inherit',
        shell: true
      });

      return new Promise((resolve, reject) => {
        child.on('close', (code) => {
          if (code === 0) {
            const stats = fs.statSync(backupPath);
            const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
            console.log(`✅ Backup completed successfully!`);
            console.log(`📏 File size: ${sizeMB} MB`);
            console.log(`📍 Location: ${backupPath}`);
            resolve(backupPath);
          } else {
            console.error(`❌ Backup failed with exit code: ${code}`);
            reject(new Error(`pg_dump failed with code ${code}`));
          }
        });

        child.on('error', (error) => {
          console.error('❌ Failed to start pg_dump:', error.message);
          reject(error);
        });
      });

    } catch (error) {
      console.error('❌ Backup failed:', error.message);
      throw error;
    }
  }

  async createCompressedBackup(customPath = null) {
    const { host, port, username, password, database } = this.config;
    const backupPath = customPath || path.join(this.dailyBackupDir, `backup-${this.timestamp}.sql.gz`);

    console.log(`🚀 Starting compressed database backup...`);
    console.log(`📊 Database: ${database}`);
    console.log(`🎯 Target: ${backupPath}`);

    try {
      // Set PGPASSWORD environment variable
      const env = { ...process.env, PGPASSWORD: password };

      // Use pg_dump with gzip compression
      const pgDumpCommand = `pg_dump --host=${host} --port=${port} --username=${username} --dbname=${database} --no-password --format=plain | gzip > "${backupPath}"`;

      console.log(`⚡ Executing: ${pgDumpCommand}`);

      execSync(pgDumpCommand, {
        env,
        stdio: 'inherit',
        shell: true
      });

      const stats = fs.statSync(backupPath);
      const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
      console.log(`✅ Compressed backup completed successfully!`);
      console.log(`📏 File size: ${sizeMB} MB`);
      console.log(`📍 Location: ${backupPath}`);

      return backupPath;

    } catch (error) {
      console.error('❌ Compressed backup failed:', error.message);
      throw error;
    }
  }

  async restoreBackup(backupPath) {
    const { host, port, username, password, database } = this.config;

    if (!fs.existsSync(backupPath)) {
      throw new Error(`Backup file not found: ${backupPath}`);
    }

    console.log(`🔄 Starting database restore...`);
    console.log(`📊 Database: ${database}`);
    console.log(`📁 Source: ${backupPath}`);

    try {
      const env = { ...process.env, PGPASSWORD: password };

      let restoreCommand;
      if (backupPath.endsWith('.gz')) {
        // Handle compressed backups
        restoreCommand = `gunzip -c "${backupPath}" | psql --host=${host} --port=${port} --username=${username} --dbname=${database} --no-password`;
      } else if (backupPath.endsWith('.dump') || backupPath.endsWith('.backup')) {
        // Handle custom format backups
        restoreCommand = `pg_restore --host=${host} --port=${port} --username=${username} --dbname=${database} --no-password --verbose "${backupPath}"`;
      } else {
        // Handle plain SQL backups
        restoreCommand = `psql --host=${host} --port=${port} --username=${username} --dbname=${database} --no-password --file="${backupPath}"`;
      }

      console.log(`⚡ Executing restore command...`);

      execSync(restoreCommand, {
        env,
        stdio: 'inherit',
        shell: true
      });

      console.log(`✅ Database restore completed successfully!`);

    } catch (error) {
      console.error('❌ Database restore failed:', error.message);
      throw error;
    }
  }

  listBackups() {
    const { backupDir } = this.config;

    if (!fs.existsSync(backupDir)) {
      console.log('📁 No backup directory found');
      return;
    }

    console.log(`📋 Backups in ${backupDir}:`);
    console.log('─'.repeat(80));

    const items = fs.readdirSync(backupDir, { withFileTypes: true })
      .filter(item => item.isDirectory())
      .sort((a, b) => b.name.localeCompare(a.name)); // Sort by date descending

    items.forEach(dir => {
      const dirPath = path.join(backupDir, dir.name);
      const files = fs.readdirSync(dirPath)
        .filter(file => file.endsWith('.sql') || file.endsWith('.sql.gz') || file.endsWith('.dump') || file.endsWith('.backup'))
        .sort((a, b) => {
          const statA = fs.statSync(path.join(dirPath, a));
          const statB = fs.statSync(path.join(dirPath, b));
          return statB.mtime - statA.mtime; // Sort by modification time descending
        });

      if (files.length > 0) {
        console.log(`📅 ${dir.name}:`);
        files.forEach(file => {
          const filePath = path.join(dirPath, file);
          const stats = fs.statSync(filePath);
          const sizeMB = (stats.size / (1024 * 1024)).toFixed(2);
          const modified = stats.mtime.toISOString().split('T')[0];
          console.log(`  📄 ${file} (${sizeMB} MB) - ${modified}`);
        });
        console.log('');
      }
    });
  }

  cleanupOldBackups() {
    const { backupDir, retentionDays } = this.config;

    if (!fs.existsSync(backupDir)) {
      return;
    }

    console.log(`🧹 Cleaning up backups older than ${retentionDays} days...`);

    const cutoffDate = new Date();
    cutoffDate.setDate(cutoffDate.getDate() - retentionDays);

    let deletedCount = 0;
    let deletedSize = 0;

    const items = fs.readdirSync(backupDir, { withFileTypes: true })
      .filter(item => item.isDirectory());

    items.forEach(dir => {
      const dirPath = path.join(backupDir, dir.name);
      const dirDate = new Date(dir.name);

      if (dirDate < cutoffDate) {
        console.log(`  🗑️ Removing old backup directory: ${dir.name}`);

        // Calculate total size before deletion
        const files = fs.readdirSync(dirPath);
        files.forEach(file => {
          const filePath = path.join(dirPath, file);
          const stats = fs.statSync(filePath);
          deletedSize += stats.size;
        });

        // Remove directory and contents
        fs.rmSync(dirPath, { recursive: true, force: true });
        deletedCount++;
      }
    });

    if (deletedCount > 0) {
      const sizeMB = (deletedSize / (1024 * 1024)).toFixed(2);
      console.log(`✅ Cleanup completed: ${deletedCount} directories removed, ${sizeMB} MB freed`);
    } else {
      console.log(`✅ No old backups to clean up`);
    }
  }

  async run() {
    const args = process.argv.slice(2);
    const command = args[0];

    this.createBackupDirectory();

    switch (command) {
      case 'backup':
        await this.createBackup();
        break;

      case 'backup:compressed':
        await this.createCompressedBackup();
        break;

      case 'backup:custom':
        const customPath = args[1];
        if (!customPath) {
          console.error('❌ Please provide a custom path for the backup');
          console.log('Usage: npm run db:backup:custom /path/to/backup.sql');
          process.exit(1);
        }
        await this.createBackup(customPath);
        break;

      case 'restore':
        const backupFile = args[1];
        if (!backupFile) {
          console.error('❌ Please provide the path to the backup file to restore');
          console.log('Usage: npm run db:restore /path/to/backup.sql');
          process.exit(1);
        }
        await this.restoreBackup(backupFile);
        break;

      case 'list':
        this.listBackups();
        break;

      case 'cleanup':
        this.cleanupOldBackups();
        break;

      case 'full':
        console.log('🔄 Running full backup routine...');
        await this.createBackup();
        await this.createCompressedBackup();
        this.cleanupOldBackups();
        console.log('✅ Full backup routine completed!');
        break;

      default:
        console.log('📖 Database Backup Tool');
        console.log('');
        console.log('Usage:');
        console.log('  npm run db:backup              # Create standard backup');
        console.log('  npm run db:backup:compressed   # Create compressed backup');
        console.log('  npm run db:backup:custom <path> # Create backup at custom path');
        console.log('  npm run db:restore <file>      # Restore from backup file');
        console.log('  npm run db:list                # List all backups');
        console.log('  npm run db:cleanup             # Remove old backups');
        console.log('  npm run db:full                # Run complete backup routine');
        console.log('');
        console.log('Environment Variables:');
        console.log('  BACKUP_DIR                    # Custom backup directory (default: ./backups)');
        console.log('  BACKUP_RETENTION_DAYS         # Days to keep backups (default: 30)');
        break;
    }
  }
}

// Run the backup tool
if (require.main === module) {
  const backup = new DatabaseBackup();
  backup.run().catch(error => {
    console.error('💥 Backup operation failed:', error.message);
    process.exit(1);
  });
}

module.exports = DatabaseBackup;