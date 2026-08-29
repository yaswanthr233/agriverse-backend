import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env.js';

export function generateAccessToken(payload) {
  const userId = payload.userId ?? payload.id ?? payload.sub;
  return jwt.sign(
    {
      sub: String(userId),
      email: payload.email,
      role: payload.role,
      fullName: payload.fullName,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN }
  );
}

export function verifyAccessToken(token) {
  try {
    return jwt.verify(token, env.JWT_SECRET);
  } catch {
    return null;
  }
}

export function generateRefreshTokenString() {
  return crypto.randomBytes(40).toString('hex');
}

export function hashToken(token) {
  return crypto.createHash('sha256').update(token).digest('hex');
}
