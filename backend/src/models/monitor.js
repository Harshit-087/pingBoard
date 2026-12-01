import mongoose from 'mongoose';

const monitorSchema = new mongoose.Schema(
  {
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
    name: { type: String, required: true },
    url: { type: String, required: true },
    intervalMinutes: { type: Number, default: 5 },
    lastStatus: { type: String, default: 'pending' },
    lastCheckedAt: Date,
    lastResponseTimeMs: Number,
  },
  { timestamps: true }
);

export default mongoose.model('Monitor', monitorSchema);