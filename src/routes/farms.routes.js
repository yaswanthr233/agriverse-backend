import { Router } from 'express';
import { z } from 'zod';
import { farmController } from '../controllers/farms.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const farmSchema = z.object({
  farmName: z.string().min(1, 'Farm name is required'),
  village: z.string().optional(),
  district: z.string().optional(),
  state: z.string().optional(),
  totalAreaAcres: z.number().positive().optional(),
  primaryActivity: z.string().optional(),
  soilType: z.string().optional(),
  hasIrrigation: z.boolean().optional(),
  imageUrl: z.string().optional(),
});

router.use(authenticate, requireRole(Role.FARMER));

router.get('/my', (req, res, next) => farmController.getMyFarm(req, res, next));
router.get('/', (req, res, next) => farmController.getMyFarm(req, res, next));

router.put('/my', validateRequest({ body: farmSchema }), (req, res, next) =>
  farmController.saveOrUpdateFarm(req, res, next)
);
router.post('/', validateRequest({ body: farmSchema }), (req, res, next) =>
  farmController.saveOrUpdateFarm(req, res, next)
);

export default router;
