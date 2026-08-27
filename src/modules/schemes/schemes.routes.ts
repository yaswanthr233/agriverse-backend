import { Router } from 'express';
import { schemeController } from './schemes.controller';
import { authenticate, optionalAuthenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { Role } from '../../common/constants';

const router = Router();

router.get('/', optionalAuthenticate, schemeController.getSchemesForUser);
router.post('/:id/apply', authenticate, requireRole(Role.FARMER, Role.ADMIN), schemeController.apply);

export default router;
