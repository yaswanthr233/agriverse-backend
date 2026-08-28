import { Router } from 'express';
import { schemeController } from '../controllers/schemes.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

router.get('/', optionalAuthenticate, (req, res, next) =>
  schemeController.getSchemes(req, res, next)
);

router.post(
  '/:id/apply',
  authenticate,
  requireRole(Role.FARMER),
  (req, res, next) => schemeController.apply(req, res, next)
);

export default router;
