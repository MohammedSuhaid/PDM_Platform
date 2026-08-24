import * as bookmarkService from '../services/bookmarkService.js';

export const toggle = async (req, res, next) => {
  try {
    const result = await bookmarkService.toggleBookmark(req.user._id, req.params.explanationId);
    res.json(result);
  } catch (error) {
    next(error);
  }
};

export const getMyBookmarks = async (req, res, next) => {
  try {
    const bookmarks = await bookmarkService.getUserBookmarks(req.user._id);
    res.json(bookmarks);
  } catch (error) {
    next(error);
  }
};
