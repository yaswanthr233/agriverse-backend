import { Router } from 'express';
import { farmController } from './farms.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { farmRequestSchema } from './farms.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.FARMER, Role.ADMIN));

router.get('/my', farmController.getMyFarm);
router.post('/', validateRequest({ body: farmRequestSchema }), farmController.saveFarm);

export default router;
