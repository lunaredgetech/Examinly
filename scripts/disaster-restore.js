#!/usr/bin/env node

/**
 * DISASTER RECOVERY RESTORE SCRIPT
 * 
 * This script can restore the database even when it's completely down.
 * It reads backup metadata from the JSON file (not the database).
 * 
 * Usage:
 *   node scripts/disaster-restore.js [backup-id]
 *   node scripts/disaster-restore.js --list
 *   node scripts/disaster-restore.js --latest
 * 
 * Examples:
 *   node scripts/disaster-restore.js --list                    # List all available backups
 *   node scripts/disaster-restore.js --latest                  # Restore from latest backup
 *   node scripts/disaster-restore.js abc-123-def-456           # Restore specific backup
 */

const fs = require('fs');
const path = require('path');
const { spawn } = require('child_process');
const readline = require('readline');

// Configuration
const BACKUP_DIR = process.env.BACKUP_DIR || path.join(process.cwd(), 'backups');
const METADATA_FILE = path.join(BACKUP_DIR, 'metadata.json');

// ANSI colors for terminal output
const colors = {
  reset: '\x1b[0m',
  bright: '\x1b[1m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
};

function log(message, color = colors.reset) {
  console.log(`${color}${message}${colors.reset}`);
}

function error(message) {
  log(`❌ ERROR: ${message}`, colors.red);
}

function success(message) {
  log(`✅ ${message}`, colors.green);
}

function warning(message) {
  log(`⚠️  ${message}`, colors.yellow);
}

function info(message) {
  log(`ℹ️  ${message}`, colors.cyan);
}

/**
 * Parse DATABASE_URL from environment
 */
function parseDatabaseUrl() {
  require('dotenv').config({ path: path.join(process.cwd(), '.env.local') });
  require('dotenv').config({ path: path.join(process.cwd(), '.env') });

  const databaseUrl = process.env.DATABASE_URL;
  if (!databaseUrl) {
    throw new Error('DATABASE_URL not found in environment variables');
  }

  try {
    const url = new URL(databaseUrl);
    return {
      host: url.hostname,
      port: url.port || '5432',
      username: decodeURIComponent(url.username),
      password: decodeURIComponent(url.password),
      database: url.pathname.slice(1), // Remove leading slash
    };
  } catch (err) {
    throw new Error(`Invalid DATABASE_URL format: ${err.message}`);
  }
}

/**
 * Read backup metadata from JSON file
 */
function readMetadata() {
  if (!fs.existsSync(METADATA_FILE)) {
    throw new Error(`Metadata file not found: ${METADATA_FILE}`);
  }

  const content = fs.readFileSync(METADATA_FILE, 'utf-8');
  const data = JSON.parse(content, (key, value) => {
    // Convert ISO date strings back to Date objects
    if (typeof value === 'string' && /^\d{4}-\d{2}-\d{2}T/.test(value)) {
      return new Date(value);
    }
    // Convert bigint strings back to regular numbers for display
    if (typeof value === 'string' && /^bigint:/.test(value)) {
      return parseInt(value.replace('bigint:', ''));
    }
    return value;
  });

  return data.backups || [];
}

/**
 * Format bytes to human-readable size
 */
function formatBytes(bytes) {
  if (bytes === 0) return '0 Bytes';
  const k = 1024;
  const sizes = ['Bytes', 'KB', 'MB', 'GB'];
  const i = Math.floor(Math.log(bytes) / Math.log(k));
  return Math.round(bytes / Math.pow(k, i) * 100) / 100 + ' ' + sizes[i];
}

/**
 * Format date to readable string
 */
function formatDate(date) {
  return new Date(date).toLocaleString('en-US', {
    year: 'numeric',
    month: 'short',
    day: 'numeric',
    hour: '2-digit',
    minute: '2-digit',
  });
}

/**
 * List all available backups
 */
function listBackups() {
  const backups = readMetadata();
  const completedBackups = backups.filter(b => b.status === 'COMPLETED');

  if (completedBackups.length === 0) {
    warning('No completed backups found.');
    return;
  }

  log('\n' + colors.bright + '📦 Available Backups:' + colors.reset + '\n');

  // Sort by date, newest first
  completedBackups.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));

  completedBackups.forEach((backup, index) => {
    const isLatest = index === 0;
    const name = backup.metadata?.name || 'Unnamed Backup';
    const type = backup.type || 'UNKNOWN';
    const size = formatBytes(backup.fileSize);
    const date = formatDate(backup.startedAt);
    const exists = fs.existsSync(backup.filePath);

    log(`${isLatest ? '🌟' : '  '} ${colors.cyan}${backup.id}${colors.reset}`);
    log(`   Name: ${name}`);
    log(`   Type: ${type} | Size: ${size} | Date: ${date}`);
    log(`   File: ${exists ? '✓ exists' : '✗ missing'}`);
    if (isLatest) log(`   ${colors.green}(Latest backup)${colors.reset}`);
    log('');
  });
}

/**
 * Get backup by ID or latest
 */
function getBackup(backupId) {
  const backups = readMetadata();
  const completedBackups = backups.filter(b => b.status === 'COMPLETED');

  if (backupId === '--latest') {
    completedBackups.sort((a, b) => new Date(b.startedAt) - new Date(a.startedAt));
    return completedBackups[0];
  }

  return completedBackups.find(b => b.id === backupId);
}

/**
 * Prompt user for confirmation
 */
function promptConfirmation(message) {
  return new Promise((resolve) => {
    const rl = readline.createInterface({
      input: process.stdin,
      output: process.stdout,
    });

    rl.question(`${colors.yellow}${message} (yes/no): ${colors.reset}`, (answer) => {
      rl.close();
      resolve(answer.toLowerCase() === 'yes' || answer.toLowerCase() === 'y');
    });
  });
}

/**
 * Execute pg_restore command
 */
function executePgRestore(config, filePath, isCompressed) {
  return new Promise((resolve, reject) => {
    const env = {
      ...process.env,
      PGPASSWORD: config.password,
    };

    const args = [
      `--host=${config.host}`,
      `--port=${config.port}`,
      `--username=${config.username}`,
      `--dbname=${config.database}`,
      '--no-password',
      '--clean',
      '--if-exists',
      '--verbose',
    ];

    if (isCompressed) {
      args.push('--format=custom');
    }

    args.push(filePath);

    info(`Executing: pg_restore ${args.join(' ')}`);

    const restore = spawn('pg_restore', args, { env });

    restore.stdout.on('data', (data) => {
      process.stdout.write(data);
    });

    restore.stderr.on('data', (data) => {
      // pg_restore writes normal output to stderr
      process.stderr.write(data);
    });

    restore.on('close', (code) => {
      if (code === 0) {
        resolve();
      } else {
        reject(new Error(`pg_restore exited with code ${code}`));
      }
    });

    restore.on('error', (err) => {
      reject(new Error(`Failed to execute pg_restore: ${err.message}`));
    });
  });
}

/**
 * Main restore function
 */
async function restoreBackup(backupId) {
  try {
    info('Starting disaster recovery restore...\n');

    // Get backup
    const backup = getBackup(backupId);
    if (!backup) {
      error(`Backup not found: ${backupId}`);
      info('Run with --list to see available backups.');
      process.exit(1);
    }

    const name = backup.metadata?.name || 'Unnamed Backup';
    const type = backup.type || 'UNKNOWN';
    const size = formatBytes(backup.fileSize);
    const date = formatDate(backup.startedAt);

    // Display backup info
    log(colors.bright + '📦 Backup Information:' + colors.reset);
    log(`   ID: ${backup.id}`);
    log(`   Name: ${name}`);
    log(`   Type: ${type}`);
    log(`   Size: ${size}`);
    log(`   Date: ${date}`);
    log(`   File: ${backup.filePath}\n`);

    // Verify file exists
    if (!fs.existsSync(backup.filePath)) {
      error(`Backup file not found: ${backup.filePath}`);
      process.exit(1);
    }

    // Parse database config
    const config = parseDatabaseUrl();
    log(colors.bright + '🗄️  Database Configuration:' + colors.reset);
    log(`   Host: ${config.host}:${config.port}`);
    log(`   Database: ${config.database}`);
    log(`   Username: ${config.username}\n`);

    // Warning
    warning('⚠️  WARNING: This will DROP and RECREATE all database objects!');
    warning('All current data will be PERMANENTLY LOST!');
    log('');

    // Confirm
    const confirmed = await promptConfirmation('Are you absolutely sure you want to proceed?');
    if (!confirmed) {
      info('Restore cancelled.');
      process.exit(0);
    }

    // Execute restore
    log('\n' + colors.bright + '🔄 Restoring database...' + colors.reset + '\n');
    const startTime = Date.now();

    await executePgRestore(config, backup.filePath, backup.metadata?.isCompressed);

    const duration = Math.round((Date.now() - startTime) / 1000);
    
    log('\n');
    success(`Database restored successfully in ${duration}s!`);
    log('');

  } catch (err) {
    log('\n');
    error(err.message);
    process.exit(1);
  }
}

/**
 * Main entry point
 */
async function main() {
  const args = process.argv.slice(2);

  if (args.length === 0 || args[0] === '--help' || args[0] === '-h') {
    log(colors.bright + '\n🚨 DISASTER RECOVERY RESTORE SCRIPT\n' + colors.reset);
    log('Usage:');
    log('  node scripts/disaster-restore.js --list              List all backups');
    log('  node scripts/disaster-restore.js --latest            Restore latest backup');
    log('  node scripts/disaster-restore.js <backup-id>         Restore specific backup');
    log('');
    return;
  }

  if (args[0] === '--list' || args[0] === '-l') {
    listBackups();
    return;
  }

  await restoreBackup(args[0]);
}

// Run
main().catch((err) => {
  error(err.message);
  process.exit(1);
});
