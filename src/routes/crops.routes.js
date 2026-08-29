import { Router } from 'express';
import { z } from 'zod';
import { cropController } from '../controllers/crops.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const cropSchema = z.object({
  cropName: z.string().min(1, 'Crop name is required'),
  variety: z.string().optional(),
  fieldAreaAcres: z.number().positive().optional(),
  sowingDate: z.string().optional(),
  expectedHarvestDate: z.string().optional(),
  status: z.enum(['PLANNED', 'GROWING', 'READY_TO_HARVEST', 'HARVESTED', 'FAILED']).optional(),
  notes: z.string().optional(),
  expectedYieldKg: z.number().positive().optional(),
});

router.use(authenticate, requireRole(Role.FARMER, Role.ADMIN));

router.get('/my', (req, res, next) => cropController.getMyCrops(req, res, next));
router.get('/', (req, res, next) => cropController.getMyCrops(req, res, next));
router.post('/', validateRequest({ body: cropSchema }), (req, res, next) =>
  cropController.addCrop(req, res, next)
);
router.put('/:id', validateRequest({ body: cropSchema.partial() }), (req, res, next) =>
  cropController.updateCrop(req, res, next)
);
router.delete('/:id', (req, res, next) => cropController.deleteCrop(req, res, next));

export default router;
