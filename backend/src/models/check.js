import mongoose from 'mongoose';

const checkSchema = new mongoose.Schema(
  {
    monitor: { type: mongoose.Schema.Types.ObjectId, ref: 'Monitor', required: true },
    status: { type: String, enum: ['up', 'down'], required: true },
    statusCode: Number,
    responseTimeMs: Number,
    error: String,
  },
  { timestamps: { createdAt: true, updatedAt: false } }
);

// compound index (speeds up "latest checks for monitor X" queries)
checkSchema.index({ monitor: 1, createdAt: -1 });

export default mongoose.model('Check', checkSchema);