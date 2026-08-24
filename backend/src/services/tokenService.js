import User from '../models/User.js';
import SkillPointTransaction from '../models/SkillPointTransaction.js';

export const transferTokens = async (senderId, { recipientEmail, amount }) => {
  const numAmount = Number(amount);
  if (numAmount <= 0) {
    const error = new Error('Amount must be positive');
    error.statusCode = 400;
    throw error;
  }

  const sender = await User.findById(senderId);
  if (!sender || sender.tokenBalance < numAmount) {
    const error = new Error('Insufficient token balance');
    error.statusCode = 400;
    throw error;
  }

  const recipient = await User.findOne({ email: recipientEmail });
  if (!recipient) {
    const error = new Error('Recipient user not found');
    error.statusCode = 404;
    throw error;
  }

  if (sender._id.toString() === recipient._id.toString()) {
    const error = new Error('Cannot transfer tokens to yourself');
    error.statusCode = 400;
    throw error;
  }

  sender.tokenBalance -= numAmount;
  recipient.tokenBalance += numAmount;

  await sender.save();
  await recipient.save();

  const tx = new SkillPointTransaction({
    fromUser: sender._id,
    toUser: recipient._id,
    amount: numAmount,
    type: 'peer_transfer'
  });
  tx.signature = tx.generateSignature();
  await tx.save();

  return { senderBalance: sender.tokenBalance, transaction: tx };
};

export const purchasePrivilege = async (userId, privilegeName, cost) => {
  const user = await User.findById(userId);
  if (!user || user.tokenBalance < cost) {
    const error = new Error('Insufficient tokens for this privilege');
    error.statusCode = 400;
    throw error;
  }

  user.tokenBalance -= cost;
  const expiresAt = new Date(Date.now() + 30 * 24 * 60 * 60 * 1000); // 30 days
  user.privileges.push({ name: privilegeName, expiresAt });
  await user.save();

  return { tokenBalance: user.tokenBalance, privileges: user.privileges };
};

export const getTransactionHistory = async (userId) => {
  return await SkillPointTransaction.find({
    $or: [{ fromUser: userId }, { toUser: userId }]
  }).populate('fromUser toUser', 'name email').sort({ createdAt: -1 });
};
