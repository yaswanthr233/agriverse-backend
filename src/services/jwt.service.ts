import jwt from 'jsonwebtoken';
import crypto from 'crypto';
import { env } from '../config/env';

export interface JwtTokenPayload {
  sub: string;
  email: string;
  role: string;
  fullName: string;
  iat?: number;
  exp?: number;
}

export function generateAccessToken(payload: {
  userId: bigint | number | string;
  email: string;
  role: string;
  fullName: string;
}): string {
  return jwt.sign(
    {
      sub: String(payload.userId),
      email: payload.email,
      role: payload.role,
      fullName: payload.fullName,
    },
    env.JWT_SECRET,
    { expiresIn: env.JWT_EXPIRES_IN as any }
  );
}

export function verifyAccessToken(token: string): JwtTokenPayload | null {
  try {
    return jwt.verify(token, env.JWT_SECRET) as JwtTokenPayload;
  } catch {
    return null;
  }
}

export function generateRefreshTokenString(): string {
  return crypto.randomBytes(40).toString('hex');
}

export function hashToken(token: string): string {
  return crypto.createHash('sha256').update(token).digest('hex');
}
