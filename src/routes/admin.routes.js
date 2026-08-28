import { Router } from 'express';
import { adminController } from '../controllers/admin.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

router.use(authenticate, requireRole(Role.ADMIN));

router.get('/stats', (req, res, next) => adminController.getDashboardStats(req, res, next));
router.get('/users', (req, res, next) => adminController.listUsers(req, res, next));
router.get('/users/:id', (req, res, next) => adminController.getUser(req, res, next));
router.put('/users/:id/active', (req, res, next) => adminController.setUserActive(req, res, next));
router.put('/users/:id/restore', (req, res, next) => adminController.restoreUser(req, res, next));
router.delete('/users/:id', (req, res, next) => adminController.deleteUser(req, res, next));

router.get('/sellers', (req, res, next) => adminController.listSellers(req, res, next));
router.get('/products', (req, res, next) => adminController.listProducts(req, res, next));
router.get('/products/:id', (req, res, next) => adminController.getProduct(req, res, next));
router.put('/products/:id/active', (req, res, next) => adminController.setProductActive(req, res, next));

router.get('/orders', (req, res, next) => adminController.listOrders(req, res, next));
router.get('/orders/:id', (req, res, next) => adminController.getOrder(req, res, next));

export default router;
