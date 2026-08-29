import { Router } from 'express';
import { z } from 'zod';
import { usersController } from '../controllers/users.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';

const router = Router();

const updateProfileSchema = z.object({
  fullName: z.string().min(2, 'Full name must be at least 2 characters').max(100).optional(),
  phone: z.string().min(10, 'Phone number must be at least 10 digits').max(15).optional(),
  city: z.string().max(100).optional().nullable(),
  state: z.string().max(100).optional().nullable(),
  avatarUrl: z.string().max(512).optional().nullable(),
});

const changePasswordSchema = z.object({
  currentPassword: z.string().min(1, 'Current password is required'),
  newPassword: z.string().min(6, 'New password must be at least 6 characters long'),
});

router.use(authenticate);

// Profile
router.get('/me', (req, res, next) => usersController.getMe(req, res, next));
router.put('/me', validateRequest({ body: updateProfileSchema }), (req, res, next) =>
  usersController.updateProfile(req, res, next)
);
router.patch('/me', validateRequest({ body: updateProfileSchema }), (req, res, next) =>
  usersController.updateProfile(req, res, next)
);

// Password
router.put('/password', validateRequest({ body: changePasswordSchema }), (req, res, next) =>
  usersController.changePassword(req, res, next)
);
router.patch('/password', validateRequest({ body: changePasswordSchema }), (req, res, next) =>
  usersController.changePassword(req, res, next)
);

export default router;

