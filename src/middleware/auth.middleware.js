import { UnauthorizedError } from '../utils/errors.js';
import { verifyAccessToken } from '../services/jwt.service.js';
import { prisma } from '../config/database.js';

export async function authenticate(req, _res, next) {
  try {
    let token;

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

export async function optionalAuthenticate(req, _res, next) {
  try {
    let token;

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
