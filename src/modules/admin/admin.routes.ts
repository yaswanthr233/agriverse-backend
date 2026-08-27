import { Router } from 'express';
import { adminController } from './admin.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { Role } from '../../common/constants';

const router = Router();

router.use(authenticate);
router.use(requireRole(Role.ADMIN));

router.get('/dashboard', adminController.dashboard);

router.get('/users', adminController.listUsers);
router.get('/users/:id', adminController.getUser);
router.patch('/users/:id/active', adminController.setUserActive);
router.post('/users/:id/restore', adminController.restoreUser);
router.delete('/users/:id', adminController.deleteUser);

router.get('/sellers', adminController.listSellers);

router.get('/products', adminController.listProducts);
router.get('/products/:id', adminController.getProduct);
router.patch('/products/:id/active', adminController.setProductActive);

router.get('/orders', adminController.listOrders);
router.get('/orders/:id', adminController.getOrder);

export default router;
