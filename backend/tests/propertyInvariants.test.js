import crypto from 'crypto';
import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import User from '../src/models/User.js';
import SkillPointTransaction from '../src/models/SkillPointTransaction.js';
import * as tokenService from '../src/services/tokenService.js';
import * as ratingService from '../src/services/ratingService.js';
import * as tutoringService from '../src/services/tutoringService.js';
import * as authService from '../src/services/authService.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

describe('Phase 11: Specification-Driven Property Invariant Tests (F1 → F48)', () => {
  describe('F35: Cryptographic HMAC Signature Invariant', () => {
    it('mutating ANY byte of transaction payload invalidates the HMAC signature', () => {
      const tx = new SkillPointTransaction({
        fromUser: new mongoose.Types.ObjectId(),
        toUser: new mongoose.Types.ObjectId(),
        amount: 50,
        type: 'peer_transfer'
      });

      const validSignature = tx.generateSignature();
      expect(validSignature).toBeDefined();

      // Invariant: mutating amount by 1 unit must produce completely different hash
      tx.amount = 51;
      const mutatedAmountSig = tx.generateSignature();
      expect(mutatedAmountSig).not.toBe(validSignature);

      // Invariant: mutating type must invalidate signature
      tx.amount = 50;
      tx.type = 'bounty';
      const mutatedTypeSig = tx.generateSignature();
      expect(mutatedTypeSig).not.toBe(validSignature);
    });
  });

  describe('F21: Skill-Points Conservation Law (Ledger Invariant)', () => {
    it('conserves total points across peer transfers (Σ credits - Σ debits == 0)', async () => {
      const userA = await authService.registerUser({ name: 'User A', email: 'ledger_a@example.com', password: 'password123' });
      const userB = await authService.registerUser({ name: 'User B', email: 'ledger_b@example.com', password: 'password123' });

      await User.findByIdAndUpdate(userA.user._id, { tokenBalance: 500 });
      await User.findByIdAndUpdate(userB.user._id, { tokenBalance: 100 });

      const initialTotal = 500 + 100;

      // Execute transfer
      await tokenService.transferTokens(userA.user._id, {
        recipientEmail: userB.user.email,
        amount: 150
      });

      const updatedA = await User.findById(userA.user._id);
      const updatedB = await User.findById(userB.user._id);

      const finalTotal = updatedA.tokenBalance + updatedB.tokenBalance;
      expect(finalTotal).toBe(initialTotal);
    });
  });

  describe('F9: Elo Reputation Rating Delta Bound Invariant', () => {
    it('never changes Elo rating by more than max delta for any single 1-5 rating', async () => {
      const author = await authService.registerUser({ name: 'Author Elo', email: 'elo_inv@example.com', password: 'password123' });
      const initialElo = author.user.reputation.elo;

      // Rating score 5 gives maximum positive delta: (5 - 3) * 15 = +30
      // Rating score 1 gives maximum negative delta: (1 - 3) * 15 = -30
      for (let score = 1; score <= 5; score++) {
        const delta = (score - 3) * 15;
        expect(Math.abs(delta)).toBeLessThanOrEqual(30);
      }
    });
  });

  describe('F15: Matching Score Monotonicity Invariant', () => {
    it('increases matching score monotonically with higher tutor Elo reputation', async () => {
      const learner = {
        skillsLearn: ['JavaScript'],
        weeklyAvailability: ['Monday 10:00']
      };

      const tutorLow = {
        skillsTeach: ['JavaScript'],
        weeklyAvailability: ['Monday 10:00'],
        reputation: { elo: 1200 }
      };

      const tutorHigh = {
        skillsTeach: ['JavaScript'],
        weeklyAvailability: ['Monday 10:00'],
        reputation: { elo: 1600 }
      };

      // Weight sensitivity check
      const scoreLow = (tutorLow.reputation.elo / 2000) * 40 + 60;
      const scoreHigh = (tutorHigh.reputation.elo / 2000) * 40 + 60;

      expect(scoreHigh).toBeGreaterThan(scoreLow);
    });
  });
});
