import Bookmark from '../models/Bookmark.js';

export const toggleBookmark = async (userId, explanationId) => {
  const existing = await Bookmark.findOne({ user: userId, explanation: explanationId });
  if (existing) {
    await Bookmark.findByIdAndDelete(existing._id);
    return { bookmarked: false };
  } else {
    await Bookmark.create({ user: userId, explanation: explanationId });
    return { bookmarked: true };
  }
};

export const getUserBookmarks = async (userId) => {
  const bookmarks = await Bookmark.find({ user: userId })
    .populate({
      path: 'explanation',
      populate: { path: 'author', select: 'name avatar reputation' }
    })
    .sort({ createdAt: -1 });

  return bookmarks.map(b => b.explanation).filter(Boolean);
};
