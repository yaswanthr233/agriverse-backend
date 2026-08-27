import { Router } from 'express';
import { cropController } from './crops.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { cropRequestSchema } from './crops.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.FARMER, Role.ADMIN));

router.get('/my', cropController.getMyCrops);
router.post('/', validateRequest({ body: cropRequestSchema }), cropController.addCrop);
router.put('/:id', validateRequest({ body: cropRequestSchema }), cropController.updateCrop);
router.delete('/:id', cropController.deleteCrop);

export default router;
