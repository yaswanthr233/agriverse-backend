"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.authController = exports.AuthController = void 0;
const auth_service_1 = require("./auth.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class AuthController {
    async register(req, res, next) {
        try {
            const result = await auth_service_1.authService.register(req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(result, 'User registered successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async login(req, res, next) {
        try {
            const userAgent = req.headers['user-agent'] || 'Unknown';
            const result = await auth_service_1.authService.login(req.body, undefined, userAgent);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Login successful'));
        }
        catch (error) {
            next(error);
        }
    }
    async refresh(req, res, next) {
        try {
            const userAgent = req.headers['user-agent'] || 'Unknown';
            const result = await auth_service_1.authService.refresh(req.body.refreshToken, undefined, userAgent);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Token refreshed successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async logout(req, res, next) {
        try {
            await auth_service_1.authService.logout(req.body.refreshToken);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Logged out successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async logoutAll(req, res, next) {
        try {
            await auth_service_1.authService.logoutAll(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Logged out from all sessions successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getMe(req, res, next) {
        try {
            const profile = await auth_service_1.authService.getProfile(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(profile, 'Profile retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateMe(req, res, next) {
        try {
            const profile = await auth_service_1.authService.updateProfile(req.user.id, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(profile, 'Profile updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async changePassword(req, res, next) {
        try {
            await auth_service_1.authService.changePassword(req.user.id, req.body.currentPassword, req.body.newPassword);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Password updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateAvatar(req, res, next) {
        try {
            const files = req.files;
            const file = req.file || files?.avatar?.[0] || files?.file?.[0];
            if (!file) {
                return res.status(400).json(ApiResponse_1.ApiResponse.error('Avatar file is required', 'INVALID_REQUEST'));
            }
            const avatarUrl = `/uploads/avatars/${file.filename}`;
            const profile = await auth_service_1.authService.updateAvatar(req.user.id, avatarUrl);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(profile, 'Avatar updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getSessions(req, res, next) {
        try {
            const currentToken = req.query.currentRefreshToken;
            const sessions = await auth_service_1.authService.getSessions(req.user.id, currentToken);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(sessions, 'Sessions retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async revokeSession(req, res, next) {
        try {
            const sessionId = BigInt(req.params.sessionId);
            await auth_service_1.authService.revokeSession(req.user.id, sessionId);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Session revoked successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async forgotPassword(req, res, next) {
        try {
            await auth_service_1.authService.forgotPassword(req.body.email);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'If that email exists, an OTP has been sent.'));
        }
        catch (error) {
            next(error);
        }
    }
    async verifyOtp(req, res, next) {
        try {
            const result = await auth_service_1.authService.verifyOtp(req.body.email, req.body.otp);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'OTP verified successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async resetPassword(req, res, next) {
        try {
            await auth_service_1.authService.resetPassword(req.body.email, req.body.otp, req.body.newPassword);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Password has been reset successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async resendOtp(req, res, next) {
        try {
            await auth_service_1.authService.resendOtp(req.body.email);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'OTP has been resent if email exists'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AuthController = AuthController;
exports.authController = new AuthController();
