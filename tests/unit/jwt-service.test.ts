import { test, describe } from 'node:test';
import assert from 'node:assert/strict';
import {
  generateAccessToken,
  verifyAccessToken,
  generateRefreshTokenString,
  hashToken,
} from '../../src/services/jwt.service';
import { Role } from '../../src/common/constants';

describe('JWT & Security Service', () => {
  const user = {
    userId: BigInt(42),
    email: 'farmer@agriverse.in',
    role: Role.FARMER,
    fullName: 'Ramesh Patel',
  };

  test('should generate and verify valid access token', () => {
    const token = generateAccessToken(user);
    assert.ok(typeof token === 'string' && token.length > 20);

    const payload = verifyAccessToken(token);
    assert.ok(payload);
    assert.equal(payload.sub, '42');
    assert.equal(payload.email, 'farmer@agriverse.in');
    assert.equal(payload.role, Role.FARMER);
  });

  test('should generate and format refresh token string', () => {
    const refreshToken = generateRefreshTokenString();
    assert.ok(typeof refreshToken === 'string');
    assert.equal(refreshToken.length, 80); // 40 random bytes as hex = 80 chars
  });

  test('should deterministically hash tokens with SHA-256', () => {
    const rawToken = 'test-sample-refresh-token';
    const hash1 = hashToken(rawToken);
    const hash2 = hashToken(rawToken);

    assert.equal(hash1, hash2);
    assert.equal(hash1.length, 64); // 256 bits = 64 hex chars
  });
});
