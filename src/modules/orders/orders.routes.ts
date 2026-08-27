import { Router } from 'express';
import { orderController } from './orders.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { placeOrderSchema, updateOrderStatusQuerySchema } from './orders.validation';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);

router.post('/', validateRequest({ body: placeOrderSchema }), orderController.placeOrder);
router.get('/my', orderController.getMyOrders);
router.get('/seller', requireRole(Role.SELLER, Role.ADMIN), orderController.getSellerOrders);
router.get('/delivery', requireRole(Role.DELIVERY_PARTNER, Role.ADMIN), orderController.getDeliveryOrders);
router.get('/delivery/earnings', requireRole(Role.DELIVERY_PARTNER, Role.ADMIN), orderController.getDeliveryEarnings);
router.get('/:id', orderController.getOrderById);
router.patch('/:id/status', validateRequest({ query: updateOrderStatusQuerySchema }), orderController.updateStatus);

export default router;
