"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authenticate = authenticate;
exports.optionalAuthenticate = optionalAuthenticate;
const errors_1 = require("../common/errors");
const jwt_service_1 = require("../services/jwt.service");
const database_1 = require("../config/database");
async function authenticate(req, _res, next) {
    try {
        let token;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7).trim();
        }
        else if (typeof req.query.token === 'string' && req.query.token.trim()) {
            // Support SSE EventSource authentication via query parameter
            token = req.query.token.trim();
        }
        if (!token) {
            throw new errors_1.UnauthorizedError('Authentication is required', 'UNAUTHENTICATED');
        }
        const payload = (0, jwt_service_1.verifyAccessToken)(token);
        if (!payload || !payload.sub || !payload.email) {
            throw new errors_1.UnauthorizedError('Authentication token is invalid or has expired', 'INVALID_TOKEN');
        }
        const userId = BigInt(payload.sub);
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
            select: { id: true, email: true, role: true, fullName: true, isActive: true, deletedAt: true },
        });
        if (!user || !user.isActive || user.deletedAt !== null) {
            throw new errors_1.UnauthorizedError('This account is not active or has been removed', 'INVALID_TOKEN');
        }
        req.user = {
            id: user.id,
            email: user.email,
            role: user.role,
            fullName: user.fullName,
        };
        next();
    }
    catch (error) {
        next(error);
    }
}
async function optionalAuthenticate(req, _res, next) {
    try {
        let token;
        const authHeader = req.headers.authorization;
        if (authHeader && authHeader.startsWith('Bearer ')) {
            token = authHeader.substring(7).trim();
        }
        else if (typeof req.query.token === 'string' && req.query.token.trim()) {
            token = req.query.token.trim();
        }
        if (!token) {
            return next();
        }
        const payload = (0, jwt_service_1.verifyAccessToken)(token);
        if (!payload || !payload.sub || !payload.email) {
            return next();
        }
        const userId = BigInt(payload.sub);
        const user = await database_1.prisma.user.findUnique({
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
    }
    catch {
        next();
    }
}
