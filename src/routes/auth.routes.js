import { Router } from 'express';
import { z } from 'zod';
import { authController } from '../controllers/auth.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';

const router = Router();

const registerSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters'),
  email: z.string().email('Invalid email address format'),
  phone: z.string().min(10, 'Phone number must be at least 10 digits'),
  password: z.string().min(6, 'Password must be at least 6 characters long'),
  role: z.enum(['FARMER', 'SELLER', 'ADMIN', 'VETERINARIAN', 'DELIVERY_PARTNER']),
  city: z.string().optional(),
  state: z.string().optional(),
});

const loginSchema = z.object({
  email: z.string().email('Invalid email address format'),
  password: z.string().min(1, 'Password is required'),
});

const refreshSchema = z.object({
  refreshToken: z.string().min(1, 'Refresh token is required'),
});

const forgotPasswordSchema = z.object({
  email: z.string().email('Invalid email address format'),
});

const verifyOtpSchema = z.object({
  email: z.string().email('Invalid email address format'),
  otp: z.string().min(6, 'OTP must be 6 digits').max(6, 'OTP must be 6 digits'),
});

const resetPasswordSchema = z.object({
  email: z.string().email('Invalid email address format'),
  otp: z.string().min(6, 'OTP must be 6 digits'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters long'),
});

router.post('/check-email', (req, res, next) => authController.checkEmail(req, res, next));
router.get('/check-email', (req, res, next) => authController.checkEmail(req, res, next));
router.post('/register', validateRequest({ body: registerSchema }), (req, res, next) => authController.register(req, res, next));
router.post('/login', validateRequest({ body: loginSchema }), (req, res, next) => authController.login(req, res, next));
router.post('/refresh', validateRequest({ body: refreshSchema }), (req, res, next) => authController.refresh(req, res, next));
router.post('/logout', (req, res, next) => authController.logout(req, res, next));

router.get('/me', authenticate, (req, res, next) => authController.getMe(req, res, next));
router.put('/profile', authenticate, (req, res, next) => authController.updateProfile(req, res, next));
router.put('/password', authenticate, (req, res, next) => authController.changePassword(req, res, next));

router.get('/sessions', authenticate, (req, res, next) => authController.getSessions(req, res, next));
router.delete('/sessions/:id', authenticate, (req, res, next) => authController.revokeSession(req, res, next));

router.post('/forgot-password', validateRequest({ body: forgotPasswordSchema }), (req, res, next) => authController.forgotPassword(req, res, next));
router.post('/verify-otp', validateRequest({ body: verifyOtpSchema }), (req, res, next) => authController.verifyOtp(req, res, next));
router.post('/reset-password', validateRequest({ body: resetPasswordSchema }), (req, res, next) => authController.resetPassword(req, res, next));
router.post('/resend-otp', validateRequest({ body: forgotPasswordSchema }), (req, res, next) => authController.resendOtp(req, res, next));

export default router;
