"use strict";
var __importDefault = (this && this.__importDefault) || function (mod) {
    return (mod && mod.__esModule) ? mod : { "default": mod };
};
Object.defineProperty(exports, "__esModule", { value: true });
exports.authService = exports.AuthService = void 0;
const bcryptjs_1 = __importDefault(require("bcryptjs"));
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const jwt_service_1 = require("../../services/jwt.service");
const email_service_1 = require("../../services/email.service");
const constants_1 = require("../../common/constants");
const REFRESH_TOKEN_DAYS = 7;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;
class AuthService {
    async register(data) {
        const emailNorm = data.email.trim().toLowerCase();
        const phoneNorm = data.phone.trim().replace(/[^\d+]/g, '');
        const existingEmail = await database_1.prisma.user.findUnique({
            where: { email: emailNorm },
        });
        if (existingEmail) {
            throw new errors_1.DuplicateResourceError('An account with this email address already exists');
        }
        const existingPhone = await database_1.prisma.user.findUnique({
            where: { phone: phoneNorm },
        });
        if (existingPhone) {
            throw new errors_1.DuplicateResourceError('An account with this phone number already exists');
        }
        const hashedPassword = await bcryptjs_1.default.hash(data.password, 10);
        const user = await database_1.prisma.$transaction(async (tx) => {
            const newUser = await tx.user.create({
                data: {
                    fullName: data.fullName.trim(),
                    email: emailNorm,
                    phone: phoneNorm,
                    password: hashedPassword,
                    role: data.role,
                    city: data.city?.trim() || null,
                    state: data.state?.trim() || null,
                    isActive: true,
                    isVerified: false,
                },
            });
            // If registered user is a farmer, create an initial default farm profile
            if (data.role === constants_1.Role.FARMER) {
                await tx.farm.create({
                    data: {
                        ownerId: newUser.id,
                        farmName: `${newUser.fullName}'s Farm`,
                        village: data.city?.trim() || undefined,
                        district: data.city?.trim() || undefined,
                        state: data.state?.trim() || undefined,
                        totalAreaAcres: 5.0,
                        primaryActivity: 'Agriculture',
                    },
                });
            }
            return newUser;
        });
        const tokens = await this.createTokenPair(user);
        const userProfile = this.mapUserProfile(user);
        return {
            ...tokens,
            ...userProfile,
            user: userProfile,
        };
    }
    async login(credentials, deviceLabel, userAgent) {
        const emailNorm = credentials.email.trim().toLowerCase();
        const user = await database_1.prisma.user.findUnique({
            where: { email: emailNorm },
        });
        if (!user || user.deletedAt !== null) {
            throw new errors_1.UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
        }
        const isMatch = await bcryptjs_1.default.compare(credentials.password, user.password);
        if (!isMatch) {
            throw new errors_1.UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
        }
        if (!user.isActive) {
            throw new errors_1.UnauthorizedError('This account has been deactivated. Please contact support.', 'ACCOUNT_DISABLED');
        }
        const tokens = await this.createTokenPair(user, deviceLabel, userAgent);
        const userProfile = this.mapUserProfile(user);
        return {
            ...tokens,
            ...userProfile,
            user: userProfile,
        };
    }
    async refresh(rawRefreshToken, deviceLabel, userAgent) {
        if (!rawRefreshToken) {
            throw new errors_1.UnauthorizedError('Refresh token is missing', 'INVALID_TOKEN');
        }
        const tokenHash = (0, jwt_service_1.hashToken)(rawRefreshToken.trim());
        const stored = await database_1.prisma.refreshToken.findUnique({
            where: { tokenHash },
            include: { user: true },
        });
        if (!stored || stored.revokedAt !== null || stored.expiresAt < new Date()) {
            throw new errors_1.UnauthorizedError('Authentication token is invalid or has expired', 'INVALID_TOKEN');
        }
        if (!stored.user.isActive || stored.user.deletedAt !== null) {
            throw new errors_1.UnauthorizedError('User account is no longer active', 'INVALID_TOKEN');
        }
        // Rotate refresh token: revoke existing and create new
        await database_1.prisma.refreshToken.update({
            where: { id: stored.id },
            data: { revokedAt: new Date() },
        });
        const newTokens = await this.createTokenPair(stored.user, deviceLabel || stored.deviceLabel || undefined, userAgent || stored.userAgent || undefined);
        const userProfile = this.mapUserProfile(stored.user);
        return {
            ...newTokens,
            ...userProfile,
            user: userProfile,
        };
    }
    async logout(rawRefreshToken) {
        if (!rawRefreshToken)
            return;
        const tokenHash = (0, jwt_service_1.hashToken)(rawRefreshToken.trim());
        await database_1.prisma.refreshToken.updateMany({
            where: { tokenHash, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
    async logoutAll(userId) {
        await database_1.prisma.refreshToken.updateMany({
            where: { userId, revokedAt: null },
            data: { revokedAt: new Date() },
        });
    }
    async getProfile(userId) {
        const user = await database_1.prisma.user.findUnique({
            where: { id: userId },
        });
        if (!user || user.deletedAt !== null) {
            throw new errors_1.ResourceNotFoundError('User not found');
        }
        return this.mapUserProfile(user);
    }
    async updateProfile(userId, data) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user || user.deletedAt !== null) {
            throw new errors_1.ResourceNotFoundError('User not found');
        }
        if (data.phone && data.phone.trim() !== user.phone) {
            const existing = await database_1.prisma.user.findUnique({ where: { phone: data.phone.trim() } });
            if (existing) {
                throw new errors_1.DuplicateResourceError('This phone number is already registered to another account');
            }
        }
        const updated = await database_1.prisma.user.update({
            where: { id: userId },
            data: {
                fullName: data.fullName ? data.fullName.trim() : undefined,
                phone: data.phone ? data.phone.trim() : undefined,
                city: data.city !== undefined ? data.city.trim() : undefined,
                state: data.state !== undefined ? data.state.trim() : undefined,
            },
        });
        return this.mapUserProfile(updated);
    }
    async changePassword(userId, currentPass, newPass) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            throw new errors_1.ResourceNotFoundError('User not found');
        const isMatch = await bcryptjs_1.default.compare(currentPass, user.password);
        if (!isMatch) {
            throw new errors_1.BadRequestError('Current password does not match', 'INVALID_CREDENTIALS');
        }
        const hashedPassword = await bcryptjs_1.default.hash(newPass, 10);
        await database_1.prisma.user.update({
            where: { id: userId },
            data: { password: hashedPassword },
        });
        // Revoke all refresh tokens on password change
        await this.logoutAll(userId);
    }
    async updateAvatar(userId, avatarUrl) {
        const updated = await database_1.prisma.user.update({
            where: { id: userId },
            data: { avatarUrl },
        });
        return this.mapUserProfile(updated);
    }
    async getSessions(userId, currentRefreshToken) {
        const currentHash = currentRefreshToken ? (0, jwt_service_1.hashToken)(currentRefreshToken.trim()) : null;
        const tokens = await database_1.prisma.refreshToken.findMany({
            where: { userId, revokedAt: null, expiresAt: { gt: new Date() } },
            orderBy: { createdAt: 'desc' },
        });
        return tokens.map((t) => ({
            id: t.id,
            deviceLabel: t.deviceLabel || 'Browser Session',
            userAgent: t.userAgent || 'Unknown Agent',
            createdAt: t.createdAt,
            expiresAt: t.expiresAt,
            isCurrent: currentHash ? t.tokenHash === currentHash : false,
        }));
    }
    async revokeSession(userId, sessionId) {
        const session = await database_1.prisma.refreshToken.findUnique({ where: { id: sessionId } });
        if (!session || session.userId !== userId) {
            throw new errors_1.ResourceNotFoundError('Session not found');
        }
        await database_1.prisma.refreshToken.update({
            where: { id: sessionId },
            data: { revokedAt: new Date() },
        });
    }
    async forgotPassword(email) {
        const user = await database_1.prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
        });
        if (!user || user.deletedAt !== null) {
            // Don't leak user existence
            return;
        }
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpHash = await bcryptjs_1.default.hash(otp, 10);
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
        await database_1.prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                otpHash,
                expiresAt,
                attemptCount: 0,
                verified: false,
                isResend: false,
            },
        });
        await (0, email_service_1.sendOtpEmail)(user.email, otp, user.fullName);
    }
    async verifyOtp(email, otp) {
        const user = await database_1.prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
        });
        if (!user)
            throw new errors_1.ResourceNotFoundError('Invalid reset request');
        const resetToken = await database_1.prisma.passwordResetToken.findFirst({
            where: {
                userId: user.id,
                verified: false,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
        });
        if (!resetToken) {
            throw new errors_1.BadRequestError('OTP has expired or is invalid. Please request a new one.', 'INVALID_REQUEST');
        }
        if (resetToken.attemptCount >= MAX_OTP_ATTEMPTS) {
            throw new errors_1.BadRequestError('Maximum verification attempts exceeded. Please request a new OTP.', 'INVALID_REQUEST');
        }
        const isMatch = await bcryptjs_1.default.compare(otp.trim(), resetToken.otpHash);
        if (!isMatch) {
            await database_1.prisma.passwordResetToken.update({
                where: { id: resetToken.id },
                data: { attemptCount: resetToken.attemptCount + 1 },
            });
            throw new errors_1.BadRequestError('Invalid OTP entered', 'INVALID_REQUEST');
        }
        await database_1.prisma.passwordResetToken.update({
            where: { id: resetToken.id },
            data: { verified: true },
        });
        return { verified: true };
    }
    async resetPassword(email, otp, newPass) {
        const user = await database_1.prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
        });
        if (!user)
            throw new errors_1.ResourceNotFoundError('Invalid reset request');
        const resetToken = await database_1.prisma.passwordResetToken.findFirst({
            where: {
                userId: user.id,
                verified: true,
                expiresAt: { gt: new Date() },
            },
            orderBy: { createdAt: 'desc' },
        });
        if (!resetToken) {
            throw new errors_1.BadRequestError('OTP verification is required before resetting password', 'INVALID_REQUEST');
        }
        const isMatch = await bcryptjs_1.default.compare(otp.trim(), resetToken.otpHash);
        if (!isMatch) {
            throw new errors_1.BadRequestError('OTP does not match verified session', 'INVALID_REQUEST');
        }
        const hashedPassword = await bcryptjs_1.default.hash(newPass, 10);
        await database_1.prisma.user.update({
            where: { id: user.id },
            data: { password: hashedPassword },
        });
        // Invalidate reset token and user sessions
        await database_1.prisma.passwordResetToken.delete({ where: { id: resetToken.id } });
        await this.logoutAll(user.id);
        await (0, email_service_1.sendPasswordResetSuccessEmail)(user.email, user.fullName);
    }
    async resendOtp(email) {
        const user = await database_1.prisma.user.findUnique({
            where: { email: email.trim().toLowerCase() },
        });
        if (!user || user.deletedAt !== null)
            return;
        const otp = Math.floor(100000 + Math.random() * 900000).toString();
        const otpHash = await bcryptjs_1.default.hash(otp, 10);
        const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);
        await database_1.prisma.passwordResetToken.create({
            data: {
                userId: user.id,
                otpHash,
                expiresAt,
                attemptCount: 0,
                verified: false,
                isResend: true,
            },
        });
        await (0, email_service_1.sendOtpEmail)(user.email, otp, user.fullName);
    }
    async createTokenPair(user, deviceLabel, userAgent) {
        const accessToken = (0, jwt_service_1.generateAccessToken)({
            userId: user.id,
            email: user.email,
            role: user.role,
            fullName: user.fullName,
        });
        const rawRefreshToken = (0, jwt_service_1.generateRefreshTokenString)();
        const tokenHash = (0, jwt_service_1.hashToken)(rawRefreshToken);
        const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);
        await database_1.prisma.refreshToken.create({
            data: {
                userId: user.id,
                tokenHash,
                expiresAt,
                deviceLabel: deviceLabel || 'Standard Browser',
                userAgent: userAgent || 'Unknown User Agent',
            },
        });
        return {
            accessToken,
            refreshToken: rawRefreshToken,
            tokenType: 'Bearer',
            expiresIn: 900, // 15 mins in seconds
        };
    }
    mapUserProfile(user) {
        return {
            id: user.id,
            fullName: user.fullName,
            email: user.email,
            phone: user.phone,
            role: user.role,
            city: user.city,
            state: user.state,
            isActive: user.isActive,
            isVerified: user.isVerified,
            avatarUrl: user.avatarUrl,
            createdAt: user.createdAt,
            updatedAt: user.updatedAt,
        };
    }
}
exports.AuthService = AuthService;
exports.authService = new AuthService();
