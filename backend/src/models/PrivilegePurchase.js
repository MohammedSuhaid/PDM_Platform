/**
 * PrivilegePurchase.js
 *
 * F36: Records a user's purchased privilege, its cost, linked transaction,
 * and expiration date (Member 4).
 */

import mongoose from 'mongoose';

const privilegePurchaseSchema = new mongoose.Schema({
  userId: { type: mongoose.Schema.Types.ObjectId, ref: 'User', required: true, index: true },
  privilegeId: { type: String, required: true },
  cost: { type: Number, required: true, min: 0 },
  transactionId: { type: mongoose.Schema.Types.ObjectId, required: true },
  purchasedAt: { type: Date, default: Date.now },
  expiresAt: { type: Date, default: null }, // null = permanent
});

const PrivilegePurchase = mongoose.models.PrivilegePurchase || mongoose.model('PrivilegePurchase', privilegePurchaseSchema);

export default PrivilegePurchase;
