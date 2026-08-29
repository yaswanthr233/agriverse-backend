import { Router } from 'express';
import { z } from 'zod';
import { preferencesService } from '../services/preferences.service.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { ApiResponse } from '../utils/ApiResponse.js';

const router = Router();

const updatePreferencesSchema = z.object({
  language: z.enum(['en', 'te', 'hi']).optional(),
  notificationsEnabled: z.boolean().optional(),
  orderNotifications: z.boolean().optional(),
  marketNotifications: z.boolean().optional(),
  weatherNotifications: z.boolean().optional(),
  aiNotifications: z.boolean().optional(),
});

router.use(authenticate);

router.get('/', async (req, res, next) => {
  try {
    const prefs = await preferencesService.getPreferences(req.user.id);
    res.status(200).json(ApiResponse.success(prefs));
  } catch (err) {
    next(err);
  }
});

const handleUpdate = async (req, res, next) => {
  try {
    const updated = await preferencesService.updatePreferences(req.user.id, req.body);
    res.status(200).json(ApiResponse.success(updated, 'Settings updated successfully'));
  } catch (err) {
    next(err);
  }
};

router.put('/', validateRequest({ body: updatePreferencesSchema }), handleUpdate);
router.patch('/', validateRequest({ body: updatePreferencesSchema }), handleUpdate);

export default router;

