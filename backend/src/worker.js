import 'dotenv/config'; // must stay the FIRST import (loads .env before queue.js reads it)
import mongoose from 'mongoose';
import { Worker } from 'bullmq';
import { connection, QUEUE_NAME, scheduleMonitor } from './queue.js';
import Monitor from './models/Monitor.js';
import Check from './models/check.js';

// Stop the worker for a minute, then restart it. Confirm it resumes without duplicate checks

async function runCheck(monitorId) {
  const monitor = await Monitor.findById(monitorId);
  if (!monitor) return; // deleted while job was queued

  const start = Date.now();
  let status = 'down';
  let statusCode = null;
  let error = null;

  try {
    const res = await fetch(monitor.url, {
      signal: AbortSignal.timeout(10000), // 10s timeout
      redirect: 'follow',
    });
    statusCode = res.status;
    status = res.ok ? 'up' : 'down'; // 2xx = up
  } catch (err) {
    error = err.name === 'TimeoutError' ? 'Timeout after 10s' : err.message;
  }

  const responseTimeMs = Date.now() - start;

  await Check.create({ monitor: monitor._id, status, statusCode, responseTimeMs, error });
  await Monitor.updateOne(
    { _id: monitor._id },
    { lastStatus: status, lastCheckedAt: new Date(), lastResponseTimeMs: responseTimeMs }
  );

  console.log(`[check] ${monitor.url} -> ${status} (${responseTimeMs}ms)`);
}

async function main() {
  await mongoose.connect(process.env.MONGO_URI);
  const { host, port, name } = mongoose.connection;
  console.log(`Worker Mongo: ${host}:${port} / db: ${name}`);

  // schedule all existing monitors (covers ones created in Phase 1)
  const monitors = await Monitor.find();
  await Promise.all(monitors.map(scheduleMonitor));
  console.log(`Scheduled ${monitors.length} monitors`);

  const worker = new Worker(QUEUE_NAME, (job) => runCheck(job.data.monitorId), {
    connection,
    concurrency: 5, // up to 5 pings in parallel
  });

  worker.on('failed', (job, err) => console.error(`Job ${job?.id} failed:`, err.message));
}

main().catch((err) => {
  console.error(err);
  process.exit(1);
});