# Database Scripts

This directory contains database utilities and backup scripts.

## Backup & Recovery Scripts

### `disaster-restore.js` - Disaster Recovery Tool

Standalone script for restoring database when it's completely down.

```bash
# List all available backups
node scripts/disaster-restore.js --list

# Restore from latest backup
node scripts/disaster-restore.js --latest

# Restore specific backup by ID
node scripts/disaster-restore.js <backup-id>
```

**Features:**
- Works independently of the application
- Reads from `backups/metadata.json`
- Verifies backup integrity before restore
- Provides interactive confirmation
- Color-coded output

### `migrate-backups-to-json.js` - Backup Migration

One-time script to migrate existing backup records to JSON format.

```bash
node scripts/migrate-backups-to-json.js
```

Run this once to export database backup records to `backups/metadata.json`.

## Utility Scripts

### `checkIds.js` - ID Verification

Run the ID check script to verify whether specific IDs exist in the database.

```bash
# from repository root
node .\scripts\checkIds.js cmejswkul0000ub40s0ir33h5 cmek208jp0001ubowok1sutfk
```

This will print whether each ID corresponds to a grade, course, or class.
