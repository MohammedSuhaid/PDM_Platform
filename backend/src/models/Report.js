import mongoose from 'mongoose';

const ReportSchema = new mongoose.Schema({
  explanation: { type: mongoose.Schema.Types.ObjectId, ref: 'Explanation', required: true },
  reporter: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  reason: { type: String, required: true },
  status: { type: String, enum: ['pending', 'reviewed', 'dismissed', 'actioned'], default: 'pending' },
  adminNotes: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

export default mongoose.model('Report', ReportSchema);
