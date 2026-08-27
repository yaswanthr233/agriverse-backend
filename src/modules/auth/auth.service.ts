import bcrypt from 'bcryptjs';
import crypto from 'crypto';
import { prisma } from '../../config/database';
import {
  BadRequestError,
  DuplicateResourceError,
  ResourceNotFoundError,
  UnauthorizedError,
} from '../../common/errors';
import {
  generateAccessToken,
  generateRefreshTokenString,
  hashToken,
} from '../../services/jwt.service';
import { sendOtpEmail, sendPasswordResetSuccessEmail } from '../../services/email.service';
import { Role } from '../../common/constants';

const REFRESH_TOKEN_DAYS = 7;
const OTP_EXPIRY_MINUTES = 10;
const MAX_OTP_ATTEMPTS = 5;

export class AuthService {
  async register(data: {
    fullName: string;
    email: string;
    phone: string;
    password: string;
    role: Role;
    city?: string;
    state?: string;
  }) {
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
          isVerified: false,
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
      user: userProfile,
    };
  }

  async login(credentials: { email: string; password: string }, deviceLabel?: string, userAgent?: string) {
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
      user: userProfile,
    };
  }

  async refresh(rawRefreshToken: string, deviceLabel?: string, userAgent?: string) {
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
      user: userProfile,
    };
  }

  async logout(rawRefreshToken?: string) {
    if (!rawRefreshToken) return;
    const tokenHash = hashToken(rawRefreshToken.trim());
    await prisma.refreshToken.updateMany({
      where: { tokenHash, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async logoutAll(userId: bigint) {
    await prisma.refreshToken.updateMany({
      where: { userId, revokedAt: null },
      data: { revokedAt: new Date() },
    });
  }

  async getProfile(userId: bigint) {
    const user = await prisma.user.findUnique({
      where: { id: userId },
    });
    if (!user || user.deletedAt !== null) {
      throw new ResourceNotFoundError('User not found');
    }
    return this.mapUserProfile(user);
  }

  async updateProfile(userId: bigint, data: { fullName?: string; phone?: string; city?: string; state?: string }) {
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
      },
    });

    return this.mapUserProfile(updated);
  }

  async changePassword(userId: bigint, currentPass: string, newPass: string) {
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

  async updateAvatar(userId: bigint, avatarUrl: string) {
    const updated = await prisma.user.update({
      where: { id: userId },
      data: { avatarUrl },
    });
    return this.mapUserProfile(updated);
  }

  async getSessions(userId: bigint, currentRefreshToken?: string) {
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

  async revokeSession(userId: bigint, sessionId: bigint) {
    const session = await prisma.refreshToken.findUnique({ where: { id: sessionId } });
    if (!session || session.userId !== userId) {
      throw new ResourceNotFoundError('Session not found');
    }
    await prisma.refreshToken.update({
      where: { id: sessionId },
      data: { revokedAt: new Date() },
    });
  }

  async forgotPassword(email: string) {
    const user = await prisma.user.findUnique({
      where: { email: email.trim().toLowerCase() },
    });
    if (!user || user.deletedAt !== null) {
      // Don't leak user existence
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

  async verifyOtp(email: string, otp: string) {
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

  async resetPassword(email: string, otp: string, newPass: string) {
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

  async resendOtp(email: string) {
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

  private async createTokenPair(user: any, deviceLabel?: string, userAgent?: string) {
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
    };
  }

  private mapUserProfile(user: any) {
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

export const authService = new AuthService();
