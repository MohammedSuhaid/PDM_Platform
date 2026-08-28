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

export const awardOrDeductRatingTokens = async (userId, delta, reason = 'rating_reward', referenceId = null) => {
  if (!delta || delta === 0) return null;
  const user = await User.findById(userId);
  if (!user) return null;

  const currentBalance = typeof user.tokenBalance === 'number' ? user.tokenBalance : 100;
  const newBalance = Math.max(0, currentBalance + delta);
  user.tokenBalance = newBalance;
  await user.save();

  const isReward = delta > 0;
  const tx = new SkillPointTransaction({
    fromUser: user._id,
    toUser: isReward ? user._id : null,
    amount: Math.abs(delta),
    type: isReward ? 'reward' : 'peer_transfer',
    referenceId: referenceId || reason
  });
  tx.signature = tx.generateSignature();
  await tx.save();

  return { newBalance, transaction: tx };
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

// Member 4 Privilege Shop & HMAC Ledger Integration (F35, F36)
import PrivilegePurchase from '../models/PrivilegePurchase.js';
import { getPrivilege, listPrivileges } from './privilegeCatalog.js';
import { signTransaction } from './hmacSigner.js';

export const getShopCatalog = async () => {
  return listPrivileges();
};

export const getMyPrivileges = async (userId) => {
  const now = new Date();
  const purchases = await PrivilegePurchase.find({
    userId,
    $or: [{ expiresAt: null }, { expiresAt: { $gt: now } }]
  }).sort({ purchasedAt: -1 }).lean();

  return purchases.map((p) => ({
    ...p,
    details: getPrivilege(p.privilegeId)
  }));
};

export const buyCatalogPrivilege = async (userId, privilegeId) => {
  const privilege = getPrivilege(privilegeId);
  if (!privilege) {
    const error = new Error(`Privilege "${privilegeId}" does not exist`);
    error.statusCode = 404;
    throw error;
  }

  const user = await User.findById(userId);
  if (!user || user.tokenBalance < privilege.cost) {
    const error = new Error(`Insufficient tokens: cost is ${privilege.cost}, available ${user?.tokenBalance || 0}`);
    error.statusCode = 400;
    throw error;
  }

  user.tokenBalance -= privilege.cost;
  const expiresAt = privilege.durationDays
    ? new Date(Date.now() + privilege.durationDays * 24 * 60 * 60 * 1000)
    : null;

  if (!Array.isArray(user.privileges)) user.privileges = [];
  user.privileges.push({ name: privilege.name, expiresAt });
  await user.save();

  const hmac = signTransaction({
    userId: user._id,
    type: 'debit',
    amount: privilege.cost,
    reason: `privilege_purchase:${privilege.id}`,
    balanceAfter: user.tokenBalance,
    createdAt: new Date()
  });

  const tx = new SkillPointTransaction({
    fromUser: user._id,
    amount: privilege.cost,
    type: 'privilege_purchase',
    signature: hmac
  });
  await tx.save();

  const purchase = await PrivilegePurchase.create({
    userId,
    privilegeId: privilege.id,
    cost: privilege.cost,
    transactionId: tx._id,
    expiresAt
  });

  return {
    purchase,
    transaction: tx,
    privilege,
    tokenBalance: user.tokenBalance
  };
};
