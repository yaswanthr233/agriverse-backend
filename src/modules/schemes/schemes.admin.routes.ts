import { Router } from 'express';
import { schemeController } from './schemes.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { schemeRequestSchema } from './schemes.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.ADMIN));

router.get('/', schemeController.listAllSchemes);
router.post('/', validateRequest({ body: schemeRequestSchema }), schemeController.createScheme);
router.put('/:id', validateRequest({ body: schemeRequestSchema }), schemeController.updateScheme);
router.delete('/:id', schemeController.deleteScheme);
router.patch('/:id/highlight', schemeController.toggleHighlight);

export default router;
