import Explanation from '../models/Explanation.js';
import Report from '../models/Report.js';

export const getModerationQueue = async () => {
  return await Explanation.find({ isFlagged: true }).populate('author', 'name email avatar reputation');
};

export const moderateExplanation = async (explanationId, action, notes = '') => {
  const explanation = await Explanation.findById(explanationId);
  if (!explanation) {
    const error = new Error('Explanation not found');
    error.statusCode = 404;
    throw error;
  }

  if (action === 'approve') {
    explanation.isFlagged = false;
    explanation.isApproved = true;
    explanation.flagReason = '';
  } else if (action === 'reject') {
    explanation.isApproved = false;
  }

  await explanation.save();
  return { message: `Explanation ${action}d successfully`, explanation };
};

export const flagExplanation = async (explanationId, userId, reason) => {
  const explanation = await Explanation.findByIdAndUpdate(
    explanationId,
    { isFlagged: true, flagReason: reason },
    { new: true }
  );

  await Report.create({
    explanation: explanationId,
    reporter: userId,
    reason
  });

  return explanation;
};
