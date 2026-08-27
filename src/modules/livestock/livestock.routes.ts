import { Router } from 'express';
import { livestockController } from './livestock.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { livestockRequestSchema } from './livestock.validation';
import { Role } from '../../common/constants';

const router = Router();

// Public routes
router.get('/marketplace', livestockController.getMarketplace);
router.get('/:id', livestockController.getById);

// Farmer authenticated routes
router.get('/my', authenticate, requireRole(Role.FARMER, Role.ADMIN), livestockController.getMyLivestock);
router.post('/', authenticate, requireRole(Role.FARMER, Role.ADMIN), validateRequest({ body: livestockRequestSchema }), livestockController.addLivestock);
router.put('/:id', authenticate, requireRole(Role.FARMER, Role.ADMIN), validateRequest({ body: livestockRequestSchema }), livestockController.updateLivestock);
router.delete('/:id', authenticate, requireRole(Role.FARMER, Role.ADMIN), livestockController.deleteLivestock);

export default router;
