import { Router } from 'express';
import { z } from 'zod';
import { orderController } from '../controllers/orders.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const placeOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.union([z.string(), z.number()]),
        quantity: z.number().int().positive('Quantity must be at least 1'),
      })
    )
    .min(1, 'Order must contain at least 1 item'),
  deliveryAddress: z.string().min(5, 'Delivery address must be at least 5 characters'),
  paymentMethod: z.string().optional(),
  paymentRef: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
});

const updateStatusSchema = z.object({
  status: z.enum([
    'PENDING',
    'CONFIRMED',
    'PACKED',
    'SHIPPED',
    'OUT_FOR_DELIVERY',
    'DELIVERED',
    'CANCELLED',
    'RETURNED',
    'REFUNDED',
  ]),
});

router.use(authenticate);

router.post(
  '/',
  validateRequest({ body: placeOrderSchema }),
  (req, res, next) => orderController.placeOrder(req, res, next)
);

router.get('/my', (req, res, next) => orderController.getMyOrders(req, res, next));

router.get(
  '/seller',
  requireRole(Role.SELLER),
  (req, res, next) => orderController.getSellerOrders(req, res, next)
);

router.get(
  ['/delivery', '/delivery/pipeline', '/delivery/orders'],
  requireRole(Role.DELIVERY_PARTNER),
  (req, res, next) => orderController.getDeliveryOrders(req, res, next)
);

router.get(
  ['/delivery/earnings', '/delivery/orders/earnings'],
  requireRole(Role.DELIVERY_PARTNER),
  (req, res, next) => orderController.getDeliveryEarnings(req, res, next)
);

router.get(
  ['/delivery/available', '/delivery/orders/available'],
  requireRole(Role.DELIVERY_PARTNER),
  (req, res, next) => deliveryController.getAvailableOrders(req, res, next)
);

router.post(
  ['/delivery/:id/claim', '/delivery/orders/:id/claim'],
  requireRole(Role.DELIVERY_PARTNER),
  (req, res, next) => deliveryController.claimOrder(req, res, next)
);

router.post(
  ['/delivery/:id/deliver', '/delivery/orders/:id/deliver'],
  requireRole(Role.DELIVERY_PARTNER),
  (req, res, next) => deliveryController.deliverOrder(req, res, next)
);

router.get('/:id', (req, res, next) => orderController.getOrderById(req, res, next));

const normalizeStatusInput = (req, _res, next) => {
  if (!req.body?.status && req.query?.status) {
    req.body = { ...req.body, status: String(req.query.status).toUpperCase() };
  } else if (req.body?.status) {
    req.body.status = String(req.body.status).toUpperCase();
  }
  next();
};

const handleUpdateStatus = (req, res, next) => orderController.updateStatus(req, res, next);

router.put(
  '/:id/status',
  normalizeStatusInput,
  validateRequest({ body: updateStatusSchema }),
  handleUpdateStatus
);

router.patch(
  '/:id/status',
  normalizeStatusInput,
  validateRequest({ body: updateStatusSchema }),
  handleUpdateStatus
);

export default router;
