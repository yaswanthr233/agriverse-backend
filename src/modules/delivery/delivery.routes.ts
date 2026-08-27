import { Router } from 'express';
import { deliveryController } from './delivery.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.DELIVERY_PARTNER, Role.ADMIN));

router.get('/orders/available', deliveryController.getAvailableOrders);
router.post('/orders/:id/claim', deliveryController.claimOrder);
router.post('/orders/:id/deliver', deliveryController.deliverOrder);

export default router;
