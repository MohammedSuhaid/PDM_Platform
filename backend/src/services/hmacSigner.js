/**
 * hmacSigner.js
 *
 * F35 / NFR-10: Deterministic HMAC signature computation and timing-safe verification
 * over ledger rows to ensure ledger immutability and detect tampering (Member 4).
 */

import crypto from 'crypto';

const SECRET = process.env.HMAC_SECRET || process.env.JWT_SECRET || 'dev_secret_change_me_in_prod';

export function canonicalize(entry) {
  return JSON.stringify({
    userId: String(entry.userId),
    type: String(entry.type),
    amount: Number(entry.amount),
    reason: String(entry.reason),
    balanceAfter: Number(entry.balanceAfter),
    createdAt: new Date(entry.createdAt || Date.now()).toISOString(),
  });
}

export function signTransaction(entry) {
  return crypto.createHmac('sha256', SECRET).update(canonicalize(entry)).digest('hex');
}

export function verifyTransaction(entry) {
  if (!entry || !entry.hmac) return false;
  const expected = signTransaction(entry);
  const a = Buffer.from(entry.hmac, 'hex');
  const b = Buffer.from(expected, 'hex');
  if (a.length !== b.length) return false;
  return crypto.timingSafeEqual(a, b);
}
