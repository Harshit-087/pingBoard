// shared queue helper
import { Queue } from 'bullmq';
import IORedis from 'ioredis';

export const QUEUE_NAME = 'checks';

export const connection = new IORedis(process.env.REDIS_URL, {
  maxRetriesPerRequest: null, // required by BullMQ workers
});

export const checkQueue = new Queue(QUEUE_NAME, { connection });

// upsert = create if missing, update if exists (idempotent, so no duplicate jobs)
export const scheduleMonitor = (m) =>
  checkQueue.upsertJobScheduler(
    `monitor:${m._id}`,
    { every: m.intervalMinutes * 60 * 1000 },
    {
      name: 'check',
      data: { monitorId: String(m._id) },
      opts: { removeOnComplete: true, removeOnFail: 100 },
    }
  );

export const unscheduleMonitor = (id) =>
  checkQueue.removeJobScheduler(`monitor:${id}`);