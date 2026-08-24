import Post from '../models/Post.js';

export const getEducationalReels = async ({ topic, page = 1, limit = 15 }) => {
  const query = {
    $or: [
      { postType: 'reel' },
      { videoUrl: { $exists: true, $ne: '' } }
    ]
  };

  if (topic && topic !== 'All') {
    query.topic = new RegExp(topic, 'i');
  }

  const reels = await Post.find(query)
    .populate('author', 'name avatar role reputation')
    .populate('comments.user', 'name avatar')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(limit);

  return reels;
};
