import { Request, Response, NextFunction } from 'express';
import { authService } from './auth.service';
import { ApiResponse } from '../../common/ApiResponse';
import path from 'path';

export class AuthController {
  async register(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.register(req.body);
      return res.status(201).json(ApiResponse.success(result, 'User registered successfully'));
    } catch (error) {
      next(error);
    }
  }

  async login(req: Request, res: Response, next: NextFunction) {
    try {
      const userAgent = req.headers['user-agent'] || 'Unknown';
      const result = await authService.login(req.body, undefined, userAgent);
      return res.status(200).json(ApiResponse.success(result, 'Login successful'));
    } catch (error) {
      next(error);
    }
  }

  async refresh(req: Request, res: Response, next: NextFunction) {
    try {
      const userAgent = req.headers['user-agent'] || 'Unknown';
      const result = await authService.refresh(req.body.refreshToken, undefined, userAgent);
      return res.status(200).json(ApiResponse.success(result, 'Token refreshed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async logout(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logout(req.body.refreshToken);
      return res.status(200).json(ApiResponse.success(null, 'Logged out successfully'));
    } catch (error) {
      next(error);
    }
  }

  async logoutAll(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.logoutAll(req.user!.id);
      return res.status(200).json(ApiResponse.success(null, 'Logged out from all sessions successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMe(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await authService.getProfile(req.user!.id);
      return res.status(200).json(ApiResponse.success(profile, 'Profile retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateMe(req: Request, res: Response, next: NextFunction) {
    try {
      const profile = await authService.updateProfile(req.user!.id, req.body);
      return res.status(200).json(ApiResponse.success(profile, 'Profile updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async changePassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.changePassword(req.user!.id, req.body.currentPassword, req.body.newPassword);
      return res.status(200).json(ApiResponse.success(null, 'Password updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateAvatar(req: Request, res: Response, next: NextFunction) {
    try {
      const files = req.files as { [fieldname: string]: Express.Multer.File[] } | undefined;
      const file = req.file || files?.avatar?.[0] || files?.file?.[0];
      if (!file) {
        return res.status(400).json(ApiResponse.error('Avatar file is required', 'INVALID_REQUEST'));
      }
      const avatarUrl = `/uploads/avatars/${file.filename}`;
      const profile = await authService.updateAvatar(req.user!.id, avatarUrl);
      return res.status(200).json(ApiResponse.success(profile, 'Avatar updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getSessions(req: Request, res: Response, next: NextFunction) {
    try {
      const currentToken = req.query.currentRefreshToken as string | undefined;
      const sessions = await authService.getSessions(req.user!.id, currentToken);
      return res.status(200).json(ApiResponse.success(sessions, 'Sessions retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async revokeSession(req: Request, res: Response, next: NextFunction) {
    try {
      const sessionId = BigInt(req.params.sessionId);
      await authService.revokeSession(req.user!.id, sessionId);
      return res.status(200).json(ApiResponse.success(null, 'Session revoked successfully'));
    } catch (error) {
      next(error);
    }
  }

  async forgotPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.forgotPassword(req.body.email);
      return res.status(200).json(ApiResponse.success(null, 'If that email exists, an OTP has been sent.'));
    } catch (error) {
      next(error);
    }
  }

  async verifyOtp(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await authService.verifyOtp(req.body.email, req.body.otp);
      return res.status(200).json(ApiResponse.success(result, 'OTP verified successfully'));
    } catch (error) {
      next(error);
    }
  }

  async resetPassword(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
      return res.status(200).json(ApiResponse.success(null, 'Password has been reset successfully'));
    } catch (error) {
      next(error);
    }
  }

  async resendOtp(req: Request, res: Response, next: NextFunction) {
    try {
      await authService.resendOtp(req.body.email);
      return res.status(200).json(ApiResponse.success(null, 'OTP has been resent if email exists'));
    } catch (error) {
      next(error);
    }
  }
}

export const authController = new AuthController();
