import { authService } from '../services/auth.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class UsersController {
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
      await authService.changePassword(
        req.user.id,
        req.body.currentPassword,
        req.body.newPassword
      );
      res.status(200).json(ApiResponse.success(null, 'Password updated successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const usersController = new UsersController();

