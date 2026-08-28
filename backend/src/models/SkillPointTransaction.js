import mongoose from 'mongoose';
import crypto from 'crypto';

const SkillPointTransactionSchema = new mongoose.Schema({
  fromUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true },
  toUser: { type: mongoose.Schema.Types.ObjectId, ref: 'User', default: null },
  amount: { type: Number, required: true },
  type: { type: String, enum: ['tutoring_payment', 'peer_transfer', 'shop_purchase', 'privilege_purchase', 'reward'], default: 'peer_transfer' },
  status: { type: String, enum: ['pending', 'completed', 'failed'], default: 'completed' },
  signature: { type: String },
  referenceId: { type: String },
  createdAt: { type: Date, default: Date.now }
});

SkillPointTransactionSchema.methods.generateSignature = function (secret = 'hmac_ledger_secret') {
  const payload = `${this.fromUser}:${this.toUser}:${this.amount}:${this.type}:${this.createdAt.getTime()}`;
  return crypto.createHmac('sha256', secret).update(payload).digest('hex');
};

export default mongoose.model('SkillPointTransaction', SkillPointTransactionSchema);
