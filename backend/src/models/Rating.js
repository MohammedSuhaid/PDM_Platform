import mongoose from 'mongoose';

const RatingSchema = new mongoose.Schema({
  explanation: { type: mongoose.Schema.Types.ObjectId, ref: 'Explanation', required: true },
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  overallScore: { type: Number, required: true, min: 1, max: 5 },
  rubricScores: {
    clarity: { type: Number, min: 1, max: 5, default: 3 },
    depth: { type: Number, min: 1, max: 5, default: 3 },
    structure: { type: Number, min: 1, max: 5, default: 3 }
  },
  feedback: { type: String, default: '' },
  createdAt: { type: Date, default: Date.now }
});

RatingSchema.index({ explanation: 1, user: 1 }, { unique: true });

export default mongoose.model('Rating', RatingSchema);
