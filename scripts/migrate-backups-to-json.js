#!/usr/bin/env node

/**
 * BACKUP MIGRATION SCRIPT
 * 
 * Exports existing backup records from the database to JSON metadata file.
 * Run this once to migrate to the new JSON-based backup system.
 * 
 * Usage:
 *   node scripts/migrate-backups-to-json.js
 */

const path = require('path');
const fs = require('fs');

async function main() {
  console.log('🔄 Starting backup migration to JSON...\n');

  // Import Prisma client
  const { PrismaClient } = require('@prisma/client');
  const prisma = new PrismaClient();

  try {
    // Get all existing backups from database
    const backups = await prisma.databaseBackup.findMany({
      orderBy: { createdAt: 'asc' }
    });

    const restorations = await prisma.backupRestoration.findMany({
      orderBy: { createdAt: 'asc' }
    });

    const schedules = await prisma.backupSchedule.findMany({
      orderBy: { createdAt: 'asc' }
    });

    console.log(`Found ${backups.length} backups`);
    console.log(`Found ${restorations.length} restorations`);
    console.log(`Found ${schedules.length} schedules\n`);

    // Transform to JSON metadata format
    const jsonBackups = backups.map(b => ({
      id: b.id,
      filename: b.fileName,
      filePath: b.filePath,
      fileSize: b.fileSize,
      status: b.status,
      type: b.type,
      trigger: b.trigger,
      checksum: b.checksum || '',
      databaseSize: b.databaseSize,
      tableCount: b.tableCount,
      compressionRatio: b.fileSize && b.databaseSize 
        ? Number(((1 - Number(b.fileSize) / Number(b.databaseSize)) * 100).toFixed(2))
        : 0,
      startedAt: b.startedAt,
      completedAt: b.completedAt,
      error: b.errorMessage,
      metadata: {
        name: b.name,
        description: b.description,
        isCompressed: b.isCompressed,
        format: b.format,
        databaseName: b.databaseName,
        recordCount: b.recordCount,
        duration: b.duration
      },
      createdBy: b.createdById,
      expiresAt: b.expiresAt
    }));

    const jsonRestorations = restorations.map(r => ({
      id: r.id,
      backupId: r.backupId,
      status: r.status,
      startedAt: r.startedAt,
      completedAt: r.completedAt,
      error: r.errorMessage,
      restoredBy: r.restoredById,
      safetyBackupId: r.preRestoreBackupId,
      metadata: {
        dropExisting: r.dropExisting,
        duration: r.duration
      }
    }));

    const jsonSchedules = schedules.map(s => ({
      id: s.id,
      name: s.name,
      cronExpression: s.cronExpression,
      enabled: s.enabled,
      retentionDays: s.retentionDays,
      type: s.type,
      lastRunAt: s.lastRunAt,
      nextRunAt: s.nextRunAt,
      createdAt: s.createdAt,
      updatedAt: s.updatedAt
    }));

    // Create metadata structure
    const metadata = {
      backups: jsonBackups,
      restorations: jsonRestorations,
      schedules: jsonSchedules,
      version: '1.0.0',
      lastUpdated: new Date()
    };

    // Ensure backup directory exists
    const backupDir = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');
    if (!fs.existsSync(backupDir)) {
      fs.mkdirSync(backupDir, { recursive: true });
    }

    // Write to JSON file
    const metadataPath = path.join(backupDir, 'metadata.json');
    const json = JSON.stringify(metadata, (key, value) => {
      // Convert BigInt to string with prefix
      if (typeof value === 'bigint') {
        return `bigint:${value.toString()}`;
      }
      return value;
    }, 2);

    fs.writeFileSync(metadataPath, json, 'utf-8');

    console.log(`✅ Successfully migrated to: ${metadataPath}`);
    console.log(`\nMigrated:`);
    console.log(`  - ${jsonBackups.length} backups`);
    console.log(`  - ${jsonRestorations.length} restorations`);
    console.log(`  - ${jsonSchedules.length} schedules`);
    console.log(`\n✅ Migration complete!\n`);
    console.log(`ℹ️  The database records are kept for UI purposes.`);
    console.log(`ℹ️  JSON metadata is now the primary source of truth.\n`);

  } catch (error) {
    console.error('❌ Migration failed:', error);
    process.exit(1);
  } finally {
    await prisma.$disconnect();
  }
}

main();
