import * as postService from '../services/postService.js';
import * as reelsService from '../services/reelsService.js';

export const createPost = async (req, res, next) => {
  try {
    const { content } = req.body;
    if (!content || !content.trim()) {
      return res.status(400).json({ message: 'Post content is required' });
    }
    const post = await postService.createPost(req.user._id, req.body);
    res.status(201).json(post);
  } catch (error) {
    next(error);
  }
};

export const getFeed = async (req, res, next) => {
  try {
    const data = await postService.getFeedPosts({
      topic: req.query.topic,
      userId: req.user?._id,
      page: req.query.page,
      limit: req.query.limit
    });
    res.json(data);
  } catch (error) {
    next(error);
  }
};

export const toggleLike = async (req, res, next) => {
  try {
    const result = await postService.toggleLike(req.params.id, req.user._id);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const addComment = async (req, res, next) => {
  try {
    const comments = await postService.addComment(req.params.id, req.user._id, req.body.text);
    res.json(comments);
  } catch (error) {
    next(error);
  }
};

export const sharePost = async (req, res, next) => {
  try {
    const targetId = req.params.id || req.body.originalPostId || req.body.postId || req.body.sharedExplanationId || req.body.explanationId;
    const shared = await postService.sharePost(req.user._id, {
      ...req.body,
      originalPostId: targetId
    });
    res.status(201).json(shared);
  } catch (error) {
    next(error);
  }
};

export const getMyTimeline = async (req, res, next) => {
  try {
    const posts = await postService.getUserPostsAndShares(req.user._id);
    res.json(posts);
  } catch (error) {
    next(error);
  }
};

export const getReels = async (req, res, next) => {
  try {
    const reels = await reelsService.getEducationalReels({
      topic: req.query.topic,
      page: req.query.page,
      limit: req.query.limit
    });
    res.json(reels);
  } catch (error) {
    next(error);
  }
};

export const uploadMediaFile = async (req, res, next) => {
  try {
    if (!req.file) {
      const error = new Error('No media file uploaded');
      error.statusCode = 400;
      throw error;
    }

    const userId = req.user._id.toString();
    const relativeUrl = `/media/${userId}/${req.file.filename}`;
    const source = req.file.mimetype.startsWith('image/')
      ? 'image'
      : req.file.mimetype.startsWith('video/')
      ? 'mp4'
      : 'file';

    res.status(201).json({
      source,
      url: relativeUrl,
      fallbackUrl: relativeUrl,
      embeddable: true,
      mime: req.file.mimetype,
      sizeBytes: req.file.size,
      status: 'live',
      probedAt: new Date()
    });
  } catch (error) {
    next(error);
  }
};
