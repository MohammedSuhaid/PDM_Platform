import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as tokenService from '../src/services/tokenService.js';
import * as authService from '../src/services/authService.js';
import User from '../src/models/User.js';
import SkillPointTransaction from '../src/models/SkillPointTransaction.js';

let mongoServer;

beforeAll(async () => {
  mongoServer = await MongoMemoryServer.create();
  await mongoose.connect(mongoServer.getUri());
});

afterAll(async () => {
  await mongoose.disconnect();
  await mongoServer.stop();
});

afterEach(async () => {
  await User.deleteMany({});
  await SkillPointTransaction.deleteMany({});
});

describe('tokenService Comprehensive Tests (F35, F36)', () => {
  it('transfers tokens with cryptographic HMAC signature and updates balances', async () => {
    const sender = await authService.registerUser({
      name: 'Sender',
      email: 'sender@example.com',
      password: 'password123'
    });
    const recipient = await authService.registerUser({
      name: 'Recipient',
      email: 'recipient@example.com',
      password: 'password123'
    });

    await User.findByIdAndUpdate(sender.user._id, { tokenBalance: 200 });

    const result = await tokenService.transferTokens(sender.user._id, {
      recipientEmail: 'recipient@example.com',
      amount: 50
    });

    expect(result.senderBalance).toBe(150);
    expect(result.transaction.amount).toBe(50);
    expect(result.transaction.signature).toBeDefined();

    const updatedSender = await User.findById(sender.user._id);
    const updatedRecipient = await User.findById(recipient.user._id);

    expect(updatedSender.tokenBalance).toBe(150);
    expect(updatedRecipient.tokenBalance).toBe(150); // 100 default + 50
  });

  it('rejects transfer when balance is insufficient', async () => {
    const sender = await authService.registerUser({
      name: 'Broke Sender',
      email: 'broke@example.com',
      password: 'password123'
    });
    await authService.registerUser({
      name: 'Recipient 2',
      email: 'rec2@example.com',
      password: 'password123'
    });

    await expect(
      tokenService.transferTokens(sender.user._id, {
        recipientEmail: 'rec2@example.com',
        amount: 500
      })
    ).rejects.toThrow('Insufficient token balance');
  });

  it('purchases privilege shop item and deducts tokens with HMAC transaction record', async () => {
    const shopper = await authService.registerUser({
      name: 'Shopper',
      email: 'shopper@example.com',
      password: 'password123'
    });

    await User.findByIdAndUpdate(shopper.user._id, { tokenBalance: 300 });

    const purchase = await tokenService.purchasePrivilege(
      shopper.user._id,
      'badge_highlight',
      50
    );

    expect(purchase.tokenBalance).toBe(250);
    expect(purchase.privileges.some(p => p.name === 'badge_highlight')).toBe(true);

    const user = await User.findById(shopper.user._id);
    expect(user.tokenBalance).toBe(250);
  });

  it('rejects privilege purchase when token balance is inadequate', async () => {
    const shopper = await authService.registerUser({
      name: 'Poor Shopper',
      email: 'poor@example.com',
      password: 'password123'
    });

    await User.findByIdAndUpdate(shopper.user._id, { tokenBalance: 10 });

    await expect(
      tokenService.purchasePrivilege(
        shopper.user._id,
        'elo_boost',
        120
      )
    ).rejects.toThrow('Insufficient tokens for this privilege');
  });

  it('retrieves shop catalog and purchases catalog perk with cryptographic HMAC signature (F35/F36)', async () => {
    const shopper = await authService.registerUser({
      name: 'Perk Buyer',
      email: 'perkbuyer@example.com',
      password: 'password123'
    });

    await User.findByIdAndUpdate(shopper.user._id, { tokenBalance: 500 });

    const catalog = await tokenService.getShopCatalog();
    expect(catalog.length).toBeGreaterThanOrEqual(4);
    const perk = catalog[0];

    const result = await tokenService.buyCatalogPrivilege(shopper.user._id, perk.id);
    expect(result.tokenBalance).toBe(500 - perk.cost);
    expect(result.purchase.privilegeId).toBe(perk.id);
    expect(result.transaction.signature).toBeDefined();

    const myPrivileges = await tokenService.getMyPrivileges(shopper.user._id);
    expect(myPrivileges.length).toBe(1);
    expect(myPrivileges[0].privilegeId).toBe(perk.id);
  });
});
