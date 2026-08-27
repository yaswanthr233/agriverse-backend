import { Router } from 'express';
import multer from 'multer';
import path from 'path';
import fs from 'fs';
import { authController } from './auth.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import {
  changePasswordSchema,
  forgotPasswordSchema,
  loginSchema,
  refreshSchema,
  registerSchema,
  resendOtpSchema,
  resetPasswordSchema,
  updateProfileSchema,
  verifyOtpSchema,
} from './auth.validation';

const uploadDir = path.resolve(process.cwd(), 'uploads', 'avatars');
if (!fs.existsSync(uploadDir)) {
  fs.mkdirSync(uploadDir, { recursive: true });
}

const storage = multer.diskStorage({
  destination: (_req, _file, cb) => {
    cb(null, uploadDir);
  },
  filename: (_req, file, cb) => {
    const ext = path.extname(file.originalname);
    const uniqueName = `avatar_${Date.now()}_${Math.round(Math.random() * 1e9)}${ext}`;
    cb(null, uniqueName);
  },
});

const upload = multer({
  storage,
  limits: { fileSize: 5 * 1024 * 1024 }, // 5 MB
  fileFilter: (_req, file, cb) => {
    if (file.mimetype.startsWith('image/')) {
      cb(null, true);
    } else {
      cb(new Error('Only image files are permitted for avatar upload'));
    }
  },
});

const router = Router();

router.post('/register', validateRequest({ body: registerSchema }), authController.register);
router.post('/login', validateRequest({ body: loginSchema }), authController.login);
router.post('/refresh', validateRequest({ body: refreshSchema }), authController.refresh);
router.post('/logout', authController.logout);
router.post('/logout-all', authenticate, authController.logoutAll);

router.get('/me', authenticate, authController.getMe);
router.put('/me', authenticate, validateRequest({ body: updateProfileSchema }), authController.updateMe);
router.patch('/me/password', authenticate, validateRequest({ body: changePasswordSchema }), authController.changePassword);
router.post(
  '/me/avatar',
  authenticate,
  upload.fields([{ name: 'avatar', maxCount: 1 }, { name: 'file', maxCount: 1 }]),
  authController.updateAvatar
);

router.get('/sessions', authenticate, authController.getSessions);
router.delete('/sessions/:sessionId', authenticate, authController.revokeSession);

router.post('/forgot-password', validateRequest({ body: forgotPasswordSchema }), authController.forgotPassword);
router.post('/verify-otp', validateRequest({ body: verifyOtpSchema }), authController.verifyOtp);
router.post('/reset-password', validateRequest({ body: resetPasswordSchema }), authController.resetPassword);
router.post('/resend-otp', validateRequest({ body: resendOtpSchema }), authController.resendOtp);

export default router;
