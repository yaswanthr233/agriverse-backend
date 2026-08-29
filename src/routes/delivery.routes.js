import { Router } from 'express';
import { deliveryController } from '../controllers/delivery.controller.js';
import { orderController } from '../controllers/orders.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

router.use(authenticate, requireRole(Role.DELIVERY_PARTNER));

// Available Orders (both /available and /orders/available)
router.get(['/available', '/orders/available'], (req, res, next) =>
  deliveryController.getAvailableOrders(req, res, next)
);

// Claim Order (both /:id/claim and /orders/:id/claim)
router.post(['/:id/claim', '/orders/:id/claim'], (req, res, next) =>
  deliveryController.claimOrder(req, res, next)
);

// Deliver Order (both /:id/deliver and /orders/:id/deliver)
router.post(['/:id/deliver', '/orders/:id/deliver'], (req, res, next) =>
  deliveryController.deliverOrder(req, res, next)
);

// Pipeline / Active & History (both /pipeline, /orders, /orders/pipeline)
router.get(['/pipeline', '/orders', '/orders/pipeline'], (req, res, next) =>
  orderController.getDeliveryOrders(req, res, next)
);

// Earnings (both /earnings, /orders/earnings)
router.get(['/earnings', '/orders/earnings'], (req, res, next) =>
  orderController.getDeliveryEarnings(req, res, next)
);

export default router;
