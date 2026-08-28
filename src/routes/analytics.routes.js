import { Router } from 'express';
import { analyticsController } from '../controllers/analytics.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

router.get(
  '/',
  authenticate,
  requireRole(Role.FARMER),
  (req, res, next) => analyticsController.getFarmerAnalytics(req, res, next)
);

export default router;
