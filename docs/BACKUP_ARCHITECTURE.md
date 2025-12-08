# Database Backup System - Architecture Overview

## Problem Solved

**Critical Issue**: The previous backup system stored backup metadata in the same database it was backing up. This meant:
- If the database crashed or became corrupted, backup metadata would be lost
- You couldn't find or restore backups when you needed them most
- The backup system was useless for true disaster recovery

## New Architecture

### Dual Storage System

The new system uses **JSON files as the primary source of truth** with database records as a non-critical cache:

```
┌─────────────────────────────────────────────────────────┐
│                   BACKUP SYSTEM                         │
├─────────────────────────────────────────────────────────┤
│                                                         │
│  PRIMARY STORAGE (Critical)                             │
│  ├── backups/metadata.json ← Source of truth           │
│  │   ├── Backup records                                │
│  │   ├── Restoration history                           │
│  │   └── Schedule configuration                        │
│  │                                                      │
│  └── backups/YYYY-MM-DD/*.backup ← Physical files      │
│                                                         │
│  SECONDARY STORAGE (Non-Critical)                      │
│  └── PostgreSQL database ← UI performance cache        │
│      └── Synced from JSON (best effort)                │
│                                                         │
└─────────────────────────────────────────────────────────┘
```

### Key Features

1. **Disaster Recovery Ready**
   - Backup metadata survives database failures
   - Standalone restore script works without database
   - Complete independence from application state

2. **Automatic Sync**
   - All operations write to JSON first (mandatory)
   - Database sync happens second (best effort)
   - If database sync fails, operations still succeed

3. **Safety First**
   - Mandatory safety backups before restoration
   - Checksum verification for integrity
   - File size validation
   - Cannot restore corrupted backups

## File Structure

```
backups/
├── metadata.json              # Primary metadata storage
├── 2025-12-06/
│   ├── full-2025-12-06T21-16-23.backup
│   └── ...
├── 2025-12-07/
│   └── ...
└── ...
```

### metadata.json Structure

```json
{
  "backups": [
    {
      "id": "uuid",
      "filename": "full-2025-12-06T21-16-23.backup",
      "filePath": "/absolute/path/to/backup",
      "fileSize": "bigint:1346158",
      "status": "COMPLETED",
      "type": "FULL",
      "trigger": "MANUAL",
      "checksum": "sha256-hash",
      "databaseSize": "bigint:20856832",
      "tableCount": 37,
      "compressionRatio": 93.55,
      "startedAt": "2025-12-06T21:16:23.576Z",
      "completedAt": "2025-12-06T21:17:18.272Z",
      "error": null,
      "metadata": {
        "name": "Regular Backup",
        "description": "",
        "isCompressed": true,
        "format": "custom",
        "databaseName": "neondb",
        "recordCount": "bigint:14152",
        "duration": 57
      },
      "createdBy": "user-id",
      "expiresAt": "2026-01-05T21:16:23.576Z"
    }
  ],
  "restorations": [...],
  "schedules": [...],
  "version": "1.0.0",
  "lastUpdated": "2025-12-07T19:42:57.786Z"
}
```

## Usage

### Normal Operations (Admin UI)

1. **Create Backup**
   - Navigate to `/admin/backups`
   - Click "Create Backup"
   - Metadata written to JSON
   - Database synced for UI

2. **Restore Backup**
   - Select backup from list
   - System creates safety backup automatically
   - Verifies integrity before restore
   - Executes pg_restore

3. **Schedule Automated Backups**
   - Set cron schedule
   - Automatic retention policy
   - Email notifications on failure

### Disaster Recovery (Database Down)

When your database is completely down/corrupted:

```bash
# 1. List available backups
node scripts/disaster-restore.js --list

# 2. Restore from latest backup
node scripts/disaster-restore.js --latest

# 3. Or restore specific backup
node scripts/disaster-restore.js <backup-id>
```

**The script works completely independently of your application!**

## Migration from Old System

If you have existing backups in the database, run the migration script:

```bash
node scripts/migrate-backups-to-json.js
```

This exports all database backup records to `backups/metadata.json`.

## Technical Implementation

### Core Components

1. **`lib/backup-metadata.ts`**
   - JSON file management
   - CRUD operations for backups, restorations, schedules
   - Atomic writes with temporary files
   - BigInt and Date serialization

2. **`lib/backup-service.ts`**
   - Uses BackupMetadataManager as primary storage
   - Database sync as non-critical operation
   - All operations wrapped in try-catch for resilience
   - Continues on database sync failures

3. **`scripts/disaster-restore.js`**
   - Standalone Node.js script
   - No dependencies on application
   - Reads metadata.json directly
   - Executes pg_restore with proper environment

### Safety Mechanisms

1. **Pre-Restore Safety Backup**
   - Always created before restoration
   - 90-day retention (longer than normal)
   - Marked as retained (won't auto-delete)
   - Verified before proceeding

2. **Integrity Verification**
   - SHA-256 checksum validation
   - File size verification
   - Existence check
   - Age warnings

3. **Atomic Operations**
   - Write to temporary file
   - Rename when complete
   - No partial states

## Benefits

✅ **True Disaster Recovery**: Restore even when database is completely gone
✅ **Data Integrity**: Checksums and size validation
✅ **Safety First**: Mandatory safety backups before restoration
✅ **Performance**: Database cache for fast UI
✅ **Resilience**: Continues working if database sync fails
✅ **Auditability**: Complete restoration history
✅ **Automation**: Scheduled backups with retention policies
✅ **Independence**: Standalone restore script

## Monitoring

The system logs all operations:

```typescript
// Success operations
console.log('Backup created:', backupId);

// Database sync failures (non-critical)
console.warn('Failed to sync to database (non-critical):', error);

// Critical failures
console.error('Backup failed:', error);
```

Monitor the `backups/metadata.json` file for backup health.

## Backup Retention

- Default: 30 days
- Configurable per backup
- Safety backups: 90 days
- Can mark backups as "retained" (never auto-delete)
- Cleanup runs automatically or on-demand

## Environment Variables

```env
DATABASE_URL=postgresql://user:pass@host:port/db
BACKUP_DIR=./backups                    # Optional, defaults to ./backups
BACKUP_RETENTION_DAYS=30                # Optional, defaults to 30
```

## Best Practices

1. **Backup the backups directory**
   - Copy `backups/` to external storage
   - Cloud storage (S3, Google Cloud, Azure)
   - Network drive
   - External hard drive

2. **Test restore regularly**
   - Verify backups work
   - Practice disaster recovery
   - Check integrity

3. **Monitor disk space**
   - Backups consume space
   - Set appropriate retention
   - Enable auto-cleanup

4. **Secure backup files**
   - Restrict file permissions
   - Encrypt if needed
   - Control access

## Future Enhancements

Potential improvements:
- Cloud storage integration (S3, Azure Blob)
- Backup encryption at rest
- Incremental backups
- Point-in-time recovery
- Multi-region backup replication
- Backup compression levels
- Email notifications for backup failures

## Troubleshooting

### Backup fails with "pg_dump not found"
Ensure PostgreSQL client tools are installed and in PATH.

### Restore fails with "permission denied"
Check database user has CREATE DATABASE permission.

### Metadata file corrupted
The system returns empty metadata on corruption. Restore from backup copy.

### Database sync warnings
These are non-critical. JSON is the source of truth. Database will re-sync.

## Support

For issues or questions:
1. Check the backup logs in console
2. Verify `backups/metadata.json` exists and is valid JSON
3. Test with disaster-restore script
4. Check PostgreSQL client tools are installed
