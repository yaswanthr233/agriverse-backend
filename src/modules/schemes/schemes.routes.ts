import { Router } from 'express';
import { schemeController } from './schemes.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);

router.get('/', schemeController.getSchemesForUser);
router.post('/:id/apply', requireRole(Role.FARMER, Role.ADMIN), schemeController.apply);

export default router;
