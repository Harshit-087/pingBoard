import 'dotenv/config';
import express from 'express';
import cors from 'cors';
import mongoose from 'mongoose';
import authRoutes from './routes/auth.js';
import monitorRoutes from './routes/monitors.js';

const app = express();
app.use(cors({ origin: process.env.CLIENT_URL }));
app.use(express.json());

app.get('/api/health', (req, res) => res.json({ ok: true }));
app.use('/api/auth', authRoutes);
app.use('/api/monitors', monitorRoutes);

mongoose
  .connect(process.env.MONGO_URI)
  .then(() => {
    const { host, port, name } = mongoose.connection;
    console.log(`Mongo connected: ${host}:${port} / db: ${name}`);
    app.listen(process.env.PORT, () =>
      console.log(`API running on port ${process.env.PORT}`)
    );
  })
  .catch((err) => {
    console.error('Mongo connection failed:', err.message);
    process.exit(1);
  });