import { authService } from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class AuthController {
  async checkEmail(req, res, next) {
    try {
      const email = req.query.email || req.body?.email;
      const result = await authService.checkEmail(email);
      res.status(200).json(ApiResponse.success(result));
    } catch (err) {
      next(err);
    }
  }

  async register(req, res, next) {
    try {
      const result = await authService.register(req.body);
      res.status(201).json(ApiResponse.success(result, 'Account registered successfully'));
    } catch (err) {
      next(err);
    }
  }

  async login(req, res, next) {
    try {
      const deviceLabel = req.headers['x-device-label'] || 'Standard Browser';
      const userAgent = req.headers['user-agent'] || 'Unknown';
      const result = await authService.login(req.body, deviceLabel, userAgent);
      res.status(200).json(ApiResponse.success(result, 'Logged in successfully'));
    } catch (err) {
      next(err);
    }
  }

  async refresh(req, res, next) {
    try {
      const refreshToken = req.body?.refreshToken;
      const deviceLabel = req.headers['x-device-label'] || 'Standard Browser';
      const userAgent = req.headers['user-agent'] || 'Unknown';
      const result = await authService.refresh(refreshToken, deviceLabel, userAgent);
      res.status(200).json(ApiResponse.success(result, 'Token refreshed successfully'));
    } catch (err) {
      next(err);
    }
  }

  async logout(req, res, next) {
    try {
      const refreshToken = req.body?.refreshToken;
      await authService.logout(refreshToken);
      res.status(200).json(ApiResponse.success(null, 'Logged out successfully'));
    } catch (err) {
      next(err);
    }
  }

  async getMe(req, res, next) {
    try {
      const profile = await authService.getProfile(req.user.id);
      res.status(200).json(ApiResponse.success(profile));
    } catch (err) {
      next(err);
    }
  }

  async updateProfile(req, res, next) {
    try {
      const updated = await authService.updateProfile(req.user.id, req.body);
      res.status(200).json(ApiResponse.success(updated, 'Profile updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async changePassword(req, res, next) {
    try {
      await authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
      res.status(200).json(ApiResponse.success(null, 'Password updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async getSessions(req, res, next) {
    try {
      const currentRefresh = req.body?.refreshToken;
      const sessions = await authService.getSessions(req.user.id, currentRefresh);
      res.status(200).json(ApiResponse.success(sessions));
    } catch (err) {
      next(err);
    }
  }

  async revokeSession(req, res, next) {
    try {
      const sessionId = BigInt(req.params.id);
      await authService.revokeSession(req.user.id, sessionId);
      res.status(200).json(ApiResponse.success(null, 'Session terminated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async forgotPassword(req, res, next) {
    try {
      await authService.forgotPassword(req.body.email);
      res.status(200).json(
        ApiResponse.success(
          null,
          'If an account exists with this email, a verification OTP has been sent'
        )
      );
    } catch (err) {
      next(err);
    }
  }

  async verifyOtp(req, res, next) {
    try {
      const result = await authService.verifyOtp(req.body.email, req.body.otp);
      res.status(200).json(ApiResponse.success(result, 'OTP verified successfully'));
    } catch (err) {
      next(err);
    }
  }

  async resetPassword(req, res, next) {
    try {
      await authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
      res.status(200).json(ApiResponse.success(null, 'Password has been reset successfully'));
    } catch (err) {
      next(err);
    }
  }

  async resendOtp(req, res, next) {
    try {
      await authService.resendOtp(req.body.email);
      res.status(200).json(ApiResponse.success(null, 'A fresh OTP has been dispatched'));
    } catch (err) {
      next(err);
    }
  }
}

export const authController = new AuthController();
