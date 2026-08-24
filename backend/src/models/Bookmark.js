import mongoose from 'mongoose';

const BookmarkSchema = new mongoose.Schema({
  user: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  explanation: { type: mongoose.Schema.Types.ObjectId, ref: 'Explanation', required: true },
  createdAt: { type: Date, default: Date.now }
});

BookmarkSchema.index({ user: 1, explanation: 1 }, { unique: true });

export default mongoose.model('Bookmark', BookmarkSchema);
