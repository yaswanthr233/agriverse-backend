import { Router } from 'express';
import { deliveryController } from '../controllers/delivery.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

router.use(authenticate, requireRole(Role.DELIVERY_PARTNER));

router.get('/available', (req, res, next) =>
  deliveryController.getAvailableOrders(req, res, next)
);
router.post('/:id/claim', (req, res, next) =>
  deliveryController.claimOrder(req, res, next)
);
router.post('/:id/deliver', (req, res, next) =>
  deliveryController.deliverOrder(req, res, next)
);

export default router;
