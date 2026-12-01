import { Router } from 'express';
import auth from '../middleware/auth.js';
import Monitor from '../models/Monitor.js';
import Check from '../models/check.js';
import { scheduleMonitor, unscheduleMonitor } from '../queue.js';

const router = Router();
router.use(auth);

router.get('/', async (req, res) => {
  const monitors = await Monitor.find({ user: req.userId }).sort('-createdAt');
  res.json(monitors);
});

router.post('/', async (req, res) => {
  try {
    const { name, url, intervalMinutes } = req.body;
    const monitor = await Monitor.create({ user: req.userId, name, url, intervalMinutes });
    await scheduleMonitor(monitor);
    res.status(201).json(monitor);
  } catch (err) {
    res.status(400).json({ message: err.message });
  }
});

router.put('/:id', async (req, res) => {
  const { name, url, intervalMinutes } = req.body; // whitelist fields
  const monitor = await Monitor.findOneAndUpdate(
    { _id: req.params.id, user: req.userId },
    { name, url, intervalMinutes },
    { new: true }
  );
  if (!monitor) return res.status(404).json({ message: 'Not found' });
  await scheduleMonitor(monitor); // upsert picks up the new interval
  res.json(monitor);
});

router.delete('/:id', async (req, res) => {
  const monitor = await Monitor.findOneAndDelete({ _id: req.params.id, user: req.userId });
  if (!monitor) return res.status(404).json({ message: 'Not found' });
  await unscheduleMonitor(monitor._id);
  await Check.deleteMany({ monitor: monitor._id });
  res.json({ message: 'Deleted' });
});

router.get('/:id/checks', async (req, res) => {
  const monitor = await Monitor.findOne({ _id: req.params.id, user: req.userId });
  if (!monitor) return res.status(404).json({ message: 'Not found' });

  const limit = Math.min(Number(req.query.limit) || 50, 200); // cap at 200
  const checks = await Check.find({ monitor: monitor._id })
    .sort('-createdAt')
    .limit(limit);
  res.json(checks);
});

router.get('/:id/stats', async (req, res) => {
  const monitor = await Monitor.findOne({ _id: req.params.id, user: req.userId });
  if (!monitor) return res.status(404).json({ message: 'Not found' });

  const hours = { '24h': 24, '7d': 168, '30d': 720 }[req.query.range] || 24;
  const since = new Date(Date.now() - hours * 3600 * 1000);

  const [result] = await Check.aggregate([
    { $match: { monitor: monitor._id, createdAt: { $gte: since } } },
    {
      $group: {
        _id: null,
        total: { $sum: 1 },
        up: { $sum: { $cond: [{ $eq: ['$status', 'up'] }, 1, 0] } },
        avgResponseMs: { $avg: '$responseTimeMs' },
      },
    },
  ]);

  const total = result?.total || 0;
  const up = result?.up || 0;

  res.json({
    range: req.query.range || '24h',
    totalChecks: total,
    downChecks: total - up,
    uptimePercent: total ? Number(((up / total) * 100).toFixed(2)) : null,
    avgResponseMs: result ? Math.round(result.avgResponseMs) : null,
  });
});

export default router;