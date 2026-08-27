import { Router } from 'express';
import { vetController } from './vets.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.FARMER, Role.ADMIN));

router.get('/', vetController.listVets);

export default router;
