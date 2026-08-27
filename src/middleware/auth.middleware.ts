import { Request, Response, NextFunction } from 'express';
import { UnauthorizedError } from '../common/errors';
import { verifyAccessToken } from '../services/jwt.service';
import { prisma } from '../config/database';

export interface AuthenticatedUser {
  id: bigint;
  email: string;
  role: string;
  fullName: string;
}

declare global {
  namespace Express {
    interface Request {
      user?: AuthenticatedUser;
    }
  }
}

export async function authenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (typeof req.query.token === 'string' && req.query.token.trim()) {
      // Support SSE EventSource authentication via query parameter
      token = req.query.token.trim();
    }

    if (!token) {
      throw new UnauthorizedError('Authentication is required', 'UNAUTHENTICATED');
    }

    const payload = verifyAccessToken(token);
    if (!payload || !payload.sub || !payload.email) {
      throw new UnauthorizedError('Authentication token is invalid or has expired', 'INVALID_TOKEN');
    }

    const userId = BigInt(payload.sub);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, fullName: true, isActive: true, deletedAt: true },
    });

    if (!user || !user.isActive || user.deletedAt !== null) {
      throw new UnauthorizedError('This account is not active or has been removed', 'INVALID_TOKEN');
    }

    req.user = {
      id: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    };

    next();
  } catch (error) {
    next(error);
  }
}

export async function optionalAuthenticate(req: Request, _res: Response, next: NextFunction) {
  try {
    let token: string | undefined;

    const authHeader = req.headers.authorization;
    if (authHeader && authHeader.startsWith('Bearer ')) {
      token = authHeader.substring(7).trim();
    } else if (typeof req.query.token === 'string' && req.query.token.trim()) {
      token = req.query.token.trim();
    }

    if (!token) {
      return next();
    }

    const payload = verifyAccessToken(token);
    if (!payload || !payload.sub || !payload.email) {
      return next();
    }

    const userId = BigInt(payload.sub);
    const user = await prisma.user.findUnique({
      where: { id: userId },
      select: { id: true, email: true, role: true, fullName: true, isActive: true, deletedAt: true },
    });

    if (user && user.isActive && user.deletedAt === null) {
      req.user = {
        id: user.id,
        email: user.email,
        role: user.role,
        fullName: user.fullName,
      };
    }

    next();
  } catch {
    next();
  }
}
