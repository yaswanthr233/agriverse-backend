import bcrypt from 'bcryptjs';
import { prisma } from '../config/database.js';
import {
  BadRequestError,
  DuplicateResourceError,
  ResourceNotFoundError,
  UnauthorizedError,
} from '../utils/errors.js';
import {
  generateAccessToken,
  generateRefreshTokenString,
  hashToken,
} from './jwt.service.js';
import { sendOtpEmail, sendPasswordResetSuccessEmail } from './email.service.js';
import { Role } from '../utils/constants.js';

const REFRESH_TOKEN_DAYS = 7;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

export class AuthService {
  async checkEmail(email) {
    const emailNorm = (email || '').trim().toLowerCase();
    if (!emailNorm) return { exists: false, isVerified: false };
    const existing = await prisma.user.findUnique({
      where: { email: emailNorm },
      select: { id: true, isVerified: true, email: true },
    });
    return {
      exists: Boolean(existing),
      isVerified: existing ? existing.isVerified : false,
      message: existing
        ? 'This email is already registered. Please log in.'
        : undefined,
    };
  }

  async register(data) {
    const emailNorm = data.email.trim().toLowerCase();
    const phoneNorm = data.phone.trim().replace(/[^\d+]/g, '');

    const existingEmail = await prisma.user.findUnique({
      where: { email: emailNorm },
    });
    if (existingEmail) {
      throw new DuplicateResourceError('An account with this email address already exists');
    }

    const existingPhone = await prisma.user.findUnique({
      where: { phone: phoneNorm },
    });
    if (existingPhone) {
      throw new DuplicateResourceError('An account with this phone number already exists');
    }

    const hashedPassword = await bcrypt.hash(data.password, 10);

    const user = await prisma.$transaction(async (tx) => {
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
          isVerified: data.isVerified !== undefined ? Boolean(data.isVerified) : true,
        },
      });

      // If registered user is a farmer, create an initial default farm profile
      if (data.role === Role.FARMER) {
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
      userId: Number(user.id),
      user: userProfile,
    };
  }

  async login(credentials, deviceLabel, userAgent) {
    const emailNorm = credentials.email.trim().toLowerCase();
    const user = await prisma.user.findUnique({
      where: { email: emailNorm },
    });

    if (!user || user.deletedAt !== null) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    const isMatch = await bcrypt.compare(credentials.password, user.password);
    if (!isMatch) {
      throw new UnauthorizedError('Invalid email or password', 'INVALID_CREDENTIALS');
    }

    if (!user.isActive) {
      throw new UnauthorizedError('This account has been deactivated. Please contact support.', 'ACCOUNT_DISABLED');
    }

    const tokens = await this.createTokenPair(user, deviceLabel, userAgent);
    const userProfile = this.mapUserProfile(user);
    return {
      ...tokens,
      ...userProfile,
      userId: Number(user.id),
      user: userProfile,
    };
  }

  async refresh(rawRefreshToken, deviceLabel, userAgent) {
    if (!rawRefreshToken) {
      throw new UnauthorizedError('Refresh token is missing', 'INVALID_TOKEN');
    }

    const tokenHash = hashToken(rawRefreshToken.trim());
    const stored = await prisma.refreshToken.findUnique({
      where: { tokenHash },
      include: { user: true },
    });

    if (!stored || stored.revokedAt !== null || stored.expiresAt < new Date()) {
      throw new UnauthorizedError('Authentication token is invalid or has expired', 'INVALID_TOKEN');
    }

    if (!stored.user.isActive || stored.user.deletedAt !== null) {
      throw new UnauthorizedError('User account is no longer active', 'INVALID_TOKEN');
    }

    // Rotate refresh token: revoke existing and create new
    await prisma.refreshToken.update({
      where: { id: stored.id },
      data: { revokedAt: new Date() },
    });

    const newTokens = await this.createTokenPair(stored.user, deviceLabel || stored.deviceLabel || undefined, userAgent || stored.userAgent || undefined);
    const userProfile = this.mapUserProfile(stored.user);
    return {
      ...newTokens,
      ...userProfile,
      userId: Number(stored.user.id),
      user: userProfile,
    };
  }

  async logout(rawRefreshToken) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken.trim());
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getProfile(userId) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
      include: { preferences: true },
    });
    if (!user || user.deletedAt !== null) {
      throw new ResourceNotFoundError('User not found');
    }
    return this.mapUserProfile(user);
  }

  async updateProfile(userId, data) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user || user.deletedAt !== null) {
      throw new ResourceNotFoundError('User not found');
    }

    if (data.phone && data.phone.trim() !== user.phone) {
      const existing = await prisma.user.findUnique({ where: { phone: data.phone.trim() } });
      if (existing) {
        throw new DuplicateResourceError('This phone number is already registered to another account');
      }
    }

    const updated = await prisma.user.update({
      where: { id: userId },
      data: {
        fullName: data.fullName ? data.fullName.trim() : undefined,
        phone: data.phone ? data.phone.trim() : undefined,
        city: data.city !== undefined ? data.city.trim() : undefined,
        state: data.state !== undefined ? data.state.trim() : undefined,
        avatarUrl: data.avatarUrl !== undefined ? data.avatarUrl : undefined,
      },
    });

    return this.mapUserProfile(updated);
  }

  async changePassword(userId, currentPass, newPass) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) throw new ResourceNotFoundError('User not found');

    const isMatch = await bcrypt.compare(currentPass, user.password);
    if (!isMatch) {
      throw new BadRequestError('Current password does not match', 'INVALID_CREDENTIALS');
    }

    const hashedPassword = await bcrypt.hash(newPass, 10);
    await prisma.user.update({
      where: { id: userId },
      data: { password: hashedPassword },
    });

    // Revoke all refresh tokens on password change
    await this.logoutAll(userId);
  }

  async updateAvatar(userId, avatarUrl) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });
    return this.mapUserProfile(updated);
  }

  async getSessions(userId, currentRefreshToken) {
    const currentHash = currentRefreshToken ? hashToken(currentRefreshToken.trim()) : null;
    const tokens = await prisma.refreshToken.findMany({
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
    const session = await prisma.refreshToken.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== userId) {
      throw new ResourceNotFoundError('Session not found');
    }
    await prisma.refreshToken.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(email) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user || user.deletedAt !== null) {
      return;
    }

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        otpHash,
        expiresAt,
        attemptCount: 0,
        verified: false,
        isResend: false,
      },
    });

    await sendOtpEmail(user.email, otp, user.fullName);
  }

  async verifyOtp(email, otp) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) throw new ResourceNotFoundError('Invalid reset request');

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        verified: false,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!resetToken) {
      throw new BadRequestError('OTP has expired or is invalid. Please request a new one.', 'INVALID_REQUEST');
    }

    if (resetToken.attemptCount >= MAX_OTP_ATTEMPTS) {
      throw new BadRequestError('Maximum verification attempts exceeded. Please request a new OTP.', 'INVALID_REQUEST');
    }

    const isMatch = await bcrypt.compare(otp.trim(), resetToken.otpHash);
    if (!isMatch) {
      await prisma.passwordResetToken.update({
        where: { id: resetToken.id },
        data: { attemptCount: resetToken.attemptCount + 1 },
      });
      throw new BadRequestError('Invalid OTP entered', 'INVALID_REQUEST');
    }

    await prisma.passwordResetToken.update({
      where: { id: resetToken.id },
      data: { verified: true },
    });

    return { verified: true };
  }

  async resetPassword(email, otp, newPass) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user) throw new ResourceNotFoundError('Invalid reset request');

    const resetToken = await prisma.passwordResetToken.findFirst({
      where: {
        userId: user.id,
        verified: true,
        expiresAt: { gt: new Date() },
      },
      orderBy: { createdAt: 'desc' },
    });

    if (!resetToken) {
      throw new BadRequestError('OTP verification is required before resetting password', 'INVALID_REQUEST');
    }

    const isMatch = await bcrypt.compare(otp.trim(), resetToken.otpHash);
    if (!isMatch) {
      throw new BadRequestError('OTP does not match verified session', 'INVALID_REQUEST');
    }

    const hashedPassword = await bcrypt.hash(newPass, 10);
    await prisma.user.update({
      where: { id: user.id },
      data: { password: hashedPassword },
    });

    // Invalidate reset token and user sessions
    await prisma.passwordResetToken.delete({ where: { id: resetToken.id } });
    await this.logoutAll(user.id);
    await sendPasswordResetSuccessEmail(user.email, user.fullName);
  }

  async resendOtp(email) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user || user.deletedAt !== null) return;

    const otp = Math.floor(100000 + Math.random() * 900000).toString();
    const otpHash = await bcrypt.hash(otp, 10);
    const expiresAt = new Date(Date.now() + OTP_EXPIRY_MINUTES * 60 * 1000);

    await prisma.passwordResetToken.create({
      data: {
        userId: user.id,
        otpHash,
        expiresAt,
        attemptCount: 0,
        verified: false,
        isResend: true,
      },
    });

    await sendOtpEmail(user.email, otp, user.fullName);
  }

  async createTokenPair(user, deviceLabel, userAgent) {
    const accessToken = generateAccessToken({
      userId: user.id,
      email: user.email,
      role: user.role,
      fullName: user.fullName,
    });

    const rawRefreshToken = generateRefreshTokenString();
    const tokenHash = hashToken(rawRefreshToken);
    const expiresAt = new Date(Date.now() + REFRESH_TOKEN_DAYS * 24 * 60 * 60 * 1000);

    await prisma.refreshToken.create({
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
      refreshExpiresIn: REFRESH_TOKEN_DAYS * 24 * 3600,
    };
  }

  mapUserProfile(user) {
    return {
      id: user.id,
      userId: Number(user.id),
      fullName: user.fullName,
      email: user.email,
      phone: user.phone,
      role: user.role,
      city: user.city,
      state: user.state,
      isActive: user.isActive,
      isVerified: user.isVerified,
      avatarUrl: user.avatarUrl,
      language: user.preferences?.language || 'en',
      preferences: user.preferences
        ? {
            language: user.preferences.language,
            notificationsEnabled: user.preferences.notificationsEnabled,
            orderNotifications: user.preferences.orderNotifications,
            marketNotifications: user.preferences.marketNotifications,
            weatherNotifications: user.preferences.weatherNotifications,
            aiNotifications: user.preferences.aiNotifications,
          }
        : undefined,
      createdAt: user.createdAt,
      updatedAt: user.updatedAt,
    };
  }
}

export const authService = new AuthService();
