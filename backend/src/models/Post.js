import mongoose from 'mongoose';

const MediaItemSchema = new mongoose.Schema({
  source: {
    type: String,
    enum: ['youtube', 'vimeo', 'twitch', 'mp4', 'hls', 'cloudinary', 'image', 'file'],
    required: true,
    default: 'mp4'
  },
  url: { type: String, required: true },
  providerId: { type: String, default: '' },
  embeddable: { type: Boolean, default: true },
  poster: { type: String, default: '' },
  durationSec: { type: Number, default: 0 },
  hlsUrl: { type: String, default: '' },
  mime: { type: String, default: '' },
  sizeBytes: { type: Number, default: 0 },
  fallbackUrl: { type: String, default: '' },
  status: {
    type: String,
    enum: ['live', 'blocked', 'broken', 'unverified'],
    default: 'unverified'
  },
  probedAt: { type: Date, default: Date.now }
}, { _id: false });

const PostSchema = new mongoose.Schema({
  author: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  content: { type: String, required: true },
  topic: { type: String, default: 'General' },
  postType: { type: String, enum: ['post', 'reel', 'shared'], default: 'post' },
  videoUrl: { type: String, default: '' },
  media: [MediaItemSchema],
  sharedPost: { type: mongoose.Schema.Types.ObjectId, ref: 'Post' },
  sharedExplanation: { type: mongoose.Schema.Types.ObjectId, ref: 'Explanation' },
  shareCommentary: { type: String, default: '' },
  likes: [{ type: mongoose.Schema.Types.ObjectId, ref: 'User' }],
  comments: [{
    user: { type: mongoose.Schema.Types.ObjectId, ref: 'User' },
    text: { type: String, required: true },
    createdAt: { type: Date, default: Date.now }
  }],
  visibility: { type: String, enum: ['public', 'private', 'friends'], default: 'private' },
  sharesCount: { type: Number, default: 0 },
  createdAt: { type: Date, default: Date.now }
});

PostSchema.index({ author: 1, createdAt: -1 });
PostSchema.index({ visibility: 1, createdAt: -1 });
PostSchema.index({ topic: 1, createdAt: -1 });
PostSchema.index({ postType: 1, createdAt: -1 });
PostSchema.index({ sharedPost: 1 });
PostSchema.index({ sharedExplanation: 1 });
PostSchema.index({ 'media.source': 1 });
PostSchema.index({ 'media.status': 1 });

export default mongoose.model('Post', PostSchema);
