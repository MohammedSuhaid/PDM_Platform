import Post from '../models/Post.js';
import Connection from '../models/Connection.js';
import { ingestMedia } from './mediaIngestService.js';

export const createPost = async (userId, { content, topic = 'General', postType = 'post', videoUrl = '', media = [] }) => {
  let mediaList = Array.isArray(media) ? [...media] : [];
  if (videoUrl && mediaList.length === 0) {
    const ingested = await ingestMedia(videoUrl);
    mediaList.push(ingested);
  }

  const post = await Post.create({
    author: userId,
    content,
    topic,
    postType,
    videoUrl,
    media: mediaList
  });
  return await post.populate('author', 'name avatar role reputation');
};

export const getFeedPosts = async ({ topic, userId, page = 1, limit = 20 }) => {
  const query = {};
  if (topic && topic !== 'All' && topic !== 'General') {
    query.topic = new RegExp(topic, 'i');
  }

  // Compute connected user IDs when viewer is authenticated
  if (userId) {
    const ids = await Connection.find({
      status: 'accepted',
      $or: [{ requester: userId }, { recipient: userId }]
    }).lean();

    const friendIds = new Set(ids.flatMap((c) => [String(c.requester), String(c.recipient)]));
    friendIds.add(String(userId));
    query.author = { $in: [...friendIds] };
  }

  // Exclude broken media posts
  query['media.status'] = { $ne: 'broken' };

  const total = await Post.countDocuments(query);
  const posts = await Post.find(query)
    .populate('author', 'name avatar role reputation')
    .populate({
      path: 'sharedPost',
      populate: { path: 'author', select: 'name avatar role reputation' }
    })
    .populate('comments.user', 'name avatar')
    .sort({ createdAt: -1 })
    .skip((page - 1) * limit)
    .limit(Number(limit));

  return { posts, total, page: Number(page), pages: Math.ceil(total / limit) };
};

export const listFeed = async (viewerId, opts = {}) => {
  const data = await getFeedPosts({
    userId: viewerId,
    topic: opts.topic,
    page: opts.page || 1,
    limit: opts.limit || 20
  });
  return data.posts;
};

export const toggleLike = async (postId, userId) => {
  const post = await Post.findById(postId);
  if (!post) {
    const error = new Error('Post not found');
    error.statusCode = 404;
    throw error;
  }

  const hasLiked = post.likes.some(id => id.toString() === userId.toString());
  const update = hasLiked
    ? { $pull: { likes: userId } }
    : { $addToSet: { likes: userId } };

  const updatedPost = await Post.findByIdAndUpdate(postId, update, { new: true });
  return {
    likesCount: updatedPost.likes.length,
    hasLiked: !hasLiked,
    likes: updatedPost.likes
  };
};

export const addComment = async (postId, userId, text) => {
  if (!text || !text.trim()) {
    const error = new Error('Comment text cannot be empty');
    error.statusCode = 400;
    throw error;
  }

  const post = await Post.findByIdAndUpdate(
    postId,
    {
      $push: {
        comments: {
          user: userId,
          text: text.trim(),
          createdAt: new Date()
        }
      }
    },
    { new: true }
  ).populate('comments.user', 'name avatar');

  if (!post) {
    const error = new Error('Post not found');
    error.statusCode = 404;
    throw error;
  }

  return post.comments;
};

export const sharePost = async (arg1, arg2, commentary = '', topic = 'General') => {
  let userId, originalPostId;
  const post1 = await Post.findById(arg1);
  if (post1) {
    originalPostId = arg1;
    userId = arg2;
  } else {
    originalPostId = arg2;
    userId = arg1;
  }

  const original = await Post.findById(originalPostId);
  if (!original) {
    const error = new Error('Original post not found');
    error.statusCode = 404;
    throw error;
  }

  const post = await Post.create({
    author: userId,
    content: commentary || `Reshared post`,
    shareCommentary: commentary,
    topic: topic || original.topic,
    postType: 'shared',
    sharedPost: originalPostId
  });

  return await post.populate([
    { path: 'author', select: 'name avatar role reputation' },
    {
      path: 'sharedPost',
      populate: { path: 'author', select: 'name avatar role reputation' }
    }
  ]);
};

export const getUserTimeline = async (userId) => {
  return await Post.find({ author: userId })
    .populate('author', 'name avatar role reputation')
    .populate({
      path: 'sharedPost',
      populate: { path: 'author', select: 'name avatar role reputation' }
    })
    .sort({ createdAt: -1 });
};
