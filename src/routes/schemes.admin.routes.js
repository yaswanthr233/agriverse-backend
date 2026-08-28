import { Router } from 'express';
import { z } from 'zod';
import { schemeController } from '../controllers/schemes.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const createSchemeSchema = z.object({
  code: z.string().min(1, 'Scheme code is required'),
  name: z.string().min(1, 'Scheme name is required'),
  category: z.string().min(1, 'Category is required'),
  benefitAmount: z.string().min(1, 'Benefit amount is required'),
  eligibilitySummary: z.string().min(1, 'Eligibility summary is required'),
  description: z.string().optional(),
  deadline: z.string().min(1, 'Deadline is required'),
  portalUrl: z.string().url('Portal URL must be a valid URL').optional(),
  ministry: z.string().optional(),
  highlight: z.boolean().optional(),
  eligibilityRule: z.enum(['ALL_FARMERS', 'SMALL_MARGINAL', 'CLUSTER_ONLY']).optional(),
});

router.use(authenticate, requireRole(Role.ADMIN));

router.get('/', (req, res, next) => schemeController.listAllSchemes(req, res, next));

router.post(
  '/',
  validateRequest({ body: createSchemeSchema }),
  (req, res, next) => schemeController.createScheme(req, res, next)
);

router.put(
  '/:id',
  validateRequest({ body: createSchemeSchema.partial() }),
  (req, res, next) => schemeController.updateScheme(req, res, next)
);

router.delete('/:id', (req, res, next) => schemeController.deleteScheme(req, res, next));

router.put('/:id/highlight', (req, res, next) =>
  schemeController.toggleHighlight(req, res, next)
);

export default router;
