import Post from '../models/Post.js';
import Explanation from '../models/Explanation.js';
import Connection from '../models/Connection.js';
import User from '../models/User.js';
import { ingestMedia } from './mediaIngestService.js';
import { createNotification } from './notificationService.js';
import logger from '../utils/logger.js';

export const createPost = async (userId, { content, topic = 'General', postType = 'post', videoUrl = '', media = [], visibility = 'public' }) => {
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
    media: mediaList,
    visibility: visibility || 'public'
  });
  return await post.populate('author', 'name avatar role reputation');
};

export const getFeedPosts = async ({ topic, userId, page = 1, limit = 20 }) => {
  const query = {};
  if (topic && topic !== 'All' && topic !== 'General') {
    query.topic = new RegExp(topic, 'i');
  }

  // Public posts are visible to all; private posts are only visible to author and their accepted connections
  if (userId) {
    const ids = await Connection.find({
      status: 'accepted',
      $or: [{ requester: userId }, { recipient: userId }]
    }).lean();

    const friendIds = new Set(ids.flatMap((c) => [String(c.requester), String(c.recipient)]));
    friendIds.add(String(userId));

    query.$or = [
      { visibility: 'public' },
      { author: { $in: [...friendIds] } }
    ];
  } else {
    query.visibility = 'public';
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
    .populate({
      path: 'sharedExplanation',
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

  if (!hasLiked && post.author && post.author.toString() !== userId.toString()) {
    User.findById(userId).select('name').then((liker) => {
      createNotification({
        recipient: post.author,
        sender: userId,
        type: 'post_like',
        title: 'New Like',
        message: `${liker?.name || 'Someone'} liked your post.`,
        entityId: post._id,
        entityType: 'post',
        url: '/feed'
      }).catch((err) => logger.error('Error creating post_like notification:', { error: err.message }));
    }).catch(() => {});
  }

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

  if (post.author && post.author.toString() !== userId.toString()) {
    User.findById(userId).select('name').then((commenter) => {
      const snippet = text.trim().length > 40 ? `${text.trim().slice(0, 40)}...` : text.trim();
      createNotification({
        recipient: post.author,
        sender: userId,
        type: 'post_comment',
        title: 'New Comment',
        message: `${commenter?.name || 'Someone'} commented on your post: "${snippet}"`,
        entityId: post._id,
        entityType: 'post',
        url: '/feed'
      }).catch((err) => logger.error('Error creating post_comment notification:', { error: err.message }));
    }).catch(() => {});
  }

  return post.comments;
};

export const sharePost = async (arg1, arg2, commentary = '', topic = 'General', extra = {}) => {
  let userId, targetId, isExplanation = false;

  const isOptionsObj =
    typeof arg2 === 'object' &&
    arg2 !== null &&
    !arg2._bsontype &&
    !arg2._id &&
    !(arg2.constructor && arg2.constructor.name === 'ObjectId') &&
    (arg2.originalPostId || arg2.postId || arg2.sharedExplanationId || arg2.explanationId || (arg2.commentary !== undefined && typeof arg1 === 'string'));

  if (isOptionsObj && (arg2.originalPostId || arg2.postId || arg2.sharedExplanationId || arg2.explanationId)) {
    userId = arg1;
    targetId = arg2.originalPostId || arg2.postId || arg2.sharedExplanationId || arg2.explanationId;
    commentary = arg2.commentary || commentary;
    topic = arg2.topic || topic;
    isExplanation = Boolean(arg2.sharedExplanationId || arg2.explanationId);
  } else {
    const post1 = await Post.findById(arg1);
    const exp1 = !post1 ? await Explanation.findById(arg1) : null;
    if (post1 || exp1) {
      targetId = arg1;
      userId = arg2?._id || arg2;
      isExplanation = Boolean(exp1);
    } else {
      targetId = arg2?._id || arg2;
      userId = arg1?._id || arg1;
      const exp2 = await Explanation.findById(targetId);
      isExplanation = Boolean(exp2);
    }
  }

  let originalPost = null;
  let originalExplanation = null;

  if (isExplanation) {
    originalExplanation = await Explanation.findById(targetId);
  } else {
    originalPost = await Post.findById(targetId);
    if (!originalPost) {
      originalExplanation = await Explanation.findById(targetId);
      if (originalExplanation) isExplanation = true;
    }
  }

  if (!originalPost && !originalExplanation) {
    const error = new Error('Original post or explanation not found');
    error.statusCode = 404;
    throw error;
  }

  if (originalPost) {
    originalPost.sharesCount = (originalPost.sharesCount || 0) + 1;
    await originalPost.save();
  }

  const post = await Post.create({
    author: userId,
    content: commentary || (isExplanation ? `Reshared explanation: ${originalExplanation.title}` : `Reshared post`),
    shareCommentary: commentary,
    topic: topic || (originalPost ? originalPost.topic : (originalExplanation.tags?.[0] || 'General')),
    postType: 'shared',
    sharedPost: isExplanation ? null : originalPost._id,
    sharedExplanation: isExplanation ? originalExplanation._id : null,
    visibility: extra?.visibility || (isOptionsObj ? arg2.visibility : 'public') || 'public'
  });

  const originalAuthorId = originalPost?.author || originalExplanation?.author;
  if (originalAuthorId && originalAuthorId.toString() !== userId.toString()) {
    User.findById(userId).select('name').then((sharer) => {
      createNotification({
        recipient: originalAuthorId,
        sender: userId,
        type: 'post_share',
        title: 'Post Reshared',
        message: `${sharer?.name || 'Someone'} shared your ${isExplanation ? 'explanation' : 'post'}.`,
        entityId: post._id,
        entityType: isExplanation ? 'explanation' : 'post',
        url: '/feed'
      }).catch((err) => logger.error('Error creating post_share notification:', { error: err.message }));
    }).catch(() => {});
  }

  return await post.populate([
    { path: 'author', select: 'name avatar role reputation' },
    {
      path: 'sharedPost',
      populate: { path: 'author', select: 'name avatar role reputation' }
    },
    {
      path: 'sharedExplanation',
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
    .populate({
      path: 'sharedExplanation',
      populate: { path: 'author', select: 'name avatar role reputation' }
    })
    .sort({ createdAt: -1 });
};

export const getUserPostsAndShares = getUserTimeline;
