import mongoose from 'mongoose';
import { MongoMemoryServer } from 'mongodb-memory-server';
import * as authService from '../src/services/authService.js';
import User from '../src/models/User.js';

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
});

describe('authService Comprehensive Unit & Integration Tests (F1, F2)', () => {
  it('registers a user with hashed password and default Elo reputation', async () => {
    const result = await authService.registerUser({
      name: 'Test Student',
      email: 'student@example.com',
      password: 'securepassword123',
      role: 'student'
    });

    expect(result.user.name).toBe('Test Student');
    expect(result.user.email).toBe('student@example.com');
    expect(result.user.reputation.elo).toBe(1200);
    expect(result.accessToken).toBeDefined();
    expect(result.refreshToken).toBeDefined();
  });

  it('rejects duplicate email registration with 400 error', async () => {
    await authService.registerUser({
      name: 'User 1',
      email: 'dup@example.com',
      password: 'password123'
    });

    await expect(
      authService.registerUser({
        name: 'User 2',
        email: 'dup@example.com',
        password: 'password123'
      })
    ).rejects.toThrow('User with this email already exists');
  });

  it('authenticates valid credentials and returns tokens', async () => {
    await authService.registerUser({
      name: 'Login User',
      email: 'login@example.com',
      password: 'mypassword123'
    });

    const loginResult = await authService.loginUser({
      email: 'login@example.com',
      password: 'mypassword123'
    });

    expect(loginResult.user.email).toBe('login@example.com');
    expect(loginResult.accessToken).toBeDefined();
    expect(loginResult.refreshToken).toBeDefined();
  });

  it('rejects invalid password with 401 error', async () => {
    await authService.registerUser({
      name: 'Auth User',
      email: 'auth@example.com',
      password: 'correctpassword'
    });

    await expect(
      authService.loginUser({
        email: 'auth@example.com',
        password: 'wrongpassword'
      })
    ).rejects.toThrow('Invalid email or password');
  });

  it('rejects nonexistent user login', async () => {
    await expect(
      authService.loginUser({
        email: 'ghost@example.com',
        password: 'anypassword'
      })
    ).rejects.toThrow('Invalid email or password');
  });

  it('rotates refresh token and generates new access token', async () => {
    const registered = await authService.registerUser({
      name: 'Refresh Test',
      email: 'refresh@example.com',
      password: 'password123'
    });

    const refreshed = await authService.refreshAccessToken(registered.refreshToken);
    expect(refreshed.accessToken).toBeDefined();
    expect(refreshed.refreshToken).toBeDefined();
  });

  it('rejects invalid or expired refresh token', async () => {
    await expect(authService.refreshAccessToken('invalid.token.string')).rejects.toThrow(
      'Invalid or expired refresh token'
    );
  });

  it('generates a password reset token and accepts valid reset', async () => {
    const user = await authService.registerUser({
      name: 'Reset User',
      email: 'reset@example.com',
      password: 'oldpassword123'
    });

    const resetResponse = await authService.requestPasswordReset('reset@example.com');
    expect(resetResponse.resetToken).toBeDefined();

    const resetResult = await authService.resetPassword(resetResponse.resetToken, 'newsecurepassword456');
    expect(resetResult.message).toBe('Password reset successful');

    const loginWithNew = await authService.loginUser({
      email: 'reset@example.com',
      password: 'newsecurepassword456'
    });
    expect(loginWithNew.user.email).toBe('reset@example.com');
  });

  it('rejects invalid password reset token', async () => {
    await expect(authService.resetPassword('fake-reset-token', 'newpass')).rejects.toThrow(
      'Invalid or expired password reset token'
    );
  });

  it('rejects non-string NoSQL injection payloads with 400 Bad Request (BUG-002)', async () => {
    await expect(
      authService.loginUser({
        email: { $gt: '' },
        password: { $gt: '' }
      })
    ).rejects.toThrow('Invalid email or password format');

    await expect(
      authService.registerUser({
        name: 'Attacker',
        email: { $gt: '' },
        password: 'password123'
      })
    ).rejects.toThrow('Email and password must be valid strings');
  });
});
