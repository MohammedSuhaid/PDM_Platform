import mongoose from 'mongoose';

const ExplanationSchema = new mongoose.Schema({
  title: { type: String, required: true },
  content: { type: String, default: '' },
  type: { type: String, enum: ['video', 'text', 'interactive'], default: 'text' },
  videoUrl: { type: String, default: '' },
  interactiveSteps: [{
    stepNumber: { type: Number },
    instruction: { type: String },
    codeSnippet: { type: String }
  }],
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  coAuthors: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  tags: [{ type: String }],
  views: { type: Number, default: 0 },
  averageRating: { type: Number, default: 0 },
  ratingBreakdown: {
    clarity: { type: Number, default: 0 },
    depth: { type: Number, default: 0 },
    structure: { type: Number, default: 0 }
  },
  ratingCount: { type: Number, default: 0 },
  version: { type: Number, default: 1 },
  versionHistory: [{
    version: { type: Number },
    content: { type: String },
    title: { type: String },
    editedAt: { type: Date, default: Date.now }
  }],
  isFlagged: { type: Boolean, default: false },
  flagReason: { type: String, default: '' },
  isApproved: { type: Boolean, default: true },
  createdAt: { type: Date, default: Date.now },
  updatedAt: { type: Date, default: Date.now }
});

ExplanationSchema.index({ isFlagged: 1, isApproved: 1, averageRating: -1 });
ExplanationSchema.index({ tags: 1, averageRating: -1 });
ExplanationSchema.index({ author: 1, createdAt: -1 });

export default mongoose.model('Explanation', ExplanationSchema);
