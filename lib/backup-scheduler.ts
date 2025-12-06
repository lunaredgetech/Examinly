import cron, { ScheduledTask } from 'node-cron';
import { prisma } from '@/lib/prisma';
import { backupService } from '@/lib/backup-service';
import { BackupStatus } from '@prisma/client';

interface ScheduledJob {
  scheduleId: string;
  task: ScheduledTask;
}

class BackupScheduler {
  private jobs: Map<string, ScheduledJob> = new Map();
  private isInitialized = false;

  async initialize(): Promise<void> {
    if (this.isInitialized) {
      console.log('[BackupScheduler] Already initialized');
      return;
    }

    console.log('[BackupScheduler] Initializing...');

    try {
      // Load all enabled schedules
      const schedules = await prisma.backupSchedule.findMany({
        where: { isEnabled: true }
      });

      console.log(`[BackupScheduler] Found ${schedules.length} enabled schedules`);

      // Create cron jobs for each schedule
      for (const schedule of schedules) {
        this.addJob(schedule.id, schedule.cronExpression, schedule.name);
      }

      // Schedule cleanup task - runs daily at 3 AM
      this.addCleanupJob();

      this.isInitialized = true;
      console.log('[BackupScheduler] Initialization complete');
    } catch (error) {
      console.error('[BackupScheduler] Initialization failed:', error);
    }
  }

  private addJob(scheduleId: string, cronExpression: string, name: string): void {
    // Validate cron expression
    if (!cron.validate(cronExpression)) {
      console.error(`[BackupScheduler] Invalid cron expression for schedule "${name}": ${cronExpression}`);
      return;
    }

    // Remove existing job if any
    this.removeJob(scheduleId);

    const task = cron.schedule(cronExpression, async () => {
      console.log(`[BackupScheduler] Running scheduled backup: ${name}`);
      
      try {
        const result = await backupService.executeScheduledBackup(scheduleId);
        
        if (result.success) {
          console.log(`[BackupScheduler] Backup completed successfully: ${name}`);
        } else {
          console.error(`[BackupScheduler] Backup failed: ${name}`, result.error);
        }
      } catch (error) {
        console.error(`[BackupScheduler] Error running backup: ${name}`, error);
        
        // Update schedule with failure
        await prisma.backupSchedule.update({
          where: { id: scheduleId },
          data: {
            lastRunAt: new Date(),
            lastStatus: BackupStatus.FAILED,
            failureCount: { increment: 1 }
          }
        });
      }
    }, {
      timezone: 'Africa/Nairobi'
    });

    this.jobs.set(scheduleId, { scheduleId, task });
    console.log(`[BackupScheduler] Added job for schedule "${name}" with cron: ${cronExpression}`);
  }

  private addCleanupJob(): void {
    // Run cleanup daily at 3 AM
    cron.schedule('0 3 * * *', async () => {
      console.log('[BackupScheduler] Running daily cleanup...');
      
      try {
        const result = await backupService.cleanupExpiredBackups();
        console.log(`[BackupScheduler] Cleanup completed: ${result.deleted} backups removed`);
      } catch (error) {
        console.error('[BackupScheduler] Cleanup failed:', error);
      }
    }, {
      timezone: 'Africa/Nairobi'
    });

    console.log('[BackupScheduler] Added daily cleanup job at 3 AM');
  }

  removeJob(scheduleId: string): void {
    const job = this.jobs.get(scheduleId);
    if (job) {
      job.task.stop();
      this.jobs.delete(scheduleId);
      console.log(`[BackupScheduler] Removed job: ${scheduleId}`);
    }
  }

  async refreshSchedule(scheduleId: string): Promise<void> {
    const schedule = await prisma.backupSchedule.findUnique({
      where: { id: scheduleId }
    });

    if (!schedule) {
      this.removeJob(scheduleId);
      return;
    }

    if (schedule.isEnabled) {
      this.addJob(schedule.id, schedule.cronExpression, schedule.name);
    } else {
      this.removeJob(scheduleId);
    }
  }

  async refreshAllSchedules(): Promise<void> {
    // Stop all current jobs
    for (const [scheduleId] of this.jobs) {
      this.removeJob(scheduleId);
    }

    // Reload from database
    const schedules = await prisma.backupSchedule.findMany({
      where: { isEnabled: true }
    });

    for (const schedule of schedules) {
      this.addJob(schedule.id, schedule.cronExpression, schedule.name);
    }
  }

  getActiveJobs(): string[] {
    return Array.from(this.jobs.keys());
  }

  stop(): void {
    console.log('[BackupScheduler] Stopping all jobs...');
    for (const [scheduleId, job] of this.jobs) {
      job.task.stop();
    }
    this.jobs.clear();
    this.isInitialized = false;
    console.log('[BackupScheduler] All jobs stopped');
  }
}

// Export singleton instance
export const backupScheduler = new BackupScheduler();

// Helper function to calculate next run time from cron expression
export function getNextRunTime(cronExpression: string, timezone = 'Africa/Nairobi'): Date | null {
  try {
    // Parse cron expression to calculate next run
    // This is a simplified implementation - for production, use a library like cron-parser
    const parts = cronExpression.trim().split(/\s+/);
    if (parts.length !== 5) return null;

    const [minute, hour, dayOfMonth, month, dayOfWeek] = parts;
    const now = new Date();
    
    // Simple calculation for common patterns
    if (minute !== '*' && hour !== '*' && dayOfMonth === '*' && month === '*' && dayOfWeek === '*') {
      // Daily schedule
      const nextRun = new Date(now);
      nextRun.setHours(parseInt(hour), parseInt(minute), 0, 0);
      if (nextRun <= now) {
        nextRun.setDate(nextRun.getDate() + 1);
      }
      return nextRun;
    }

    // For more complex patterns, return null (would need cron-parser library)
    return null;
  } catch {
    return null;
  }
}
