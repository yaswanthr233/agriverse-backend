import { Router } from 'express';
import { z } from 'zod';
import { livestockController } from '../controllers/livestock.controller.js';
import { authenticate, optionalAuthenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const livestockSchema = z.object({
  name: z.string().min(1, 'Livestock identifier / tag is required'),
  breed: z.string().min(1, 'Breed is required'),
  age: z.string().optional(),
  weightKg: z.number().positive().optional(),
  healthStatus: z.string().optional(),
  milkYield: z.string().optional(),
  vaccinated: z.boolean().optional(),
  certified: z.boolean().optional(),
  forSale: z.boolean().optional(),
  price: z.number().nonnegative().optional(),
  location: z.string().optional(),
  imageUrl: z.string().optional(),
  notes: z.string().optional(),
});

router.get('/marketplace', optionalAuthenticate, (req, res, next) =>
  livestockController.getMarketplace(req, res, next)
);

router.get('/my', authenticate, requireRole(Role.FARMER), (req, res, next) =>
  livestockController.getMyLivestock(req, res, next)
);

router.get('/:id', optionalAuthenticate, (req, res, next) =>
  livestockController.getById(req, res, next)
);

router.post(
  '/',
  authenticate,
  requireRole(Role.FARMER),
  validateRequest({ body: livestockSchema }),
  (req, res, next) => livestockController.addLivestock(req, res, next)
);

router.put(
  '/:id',
  authenticate,
  requireRole(Role.FARMER),
  validateRequest({ body: livestockSchema.partial() }),
  (req, res, next) => livestockController.updateLivestock(req, res, next)
);

router.delete(
  '/:id',
  authenticate,
  requireRole(Role.FARMER),
  (req, res, next) => livestockController.deleteLivestock(req, res, next)
);

export default router;
