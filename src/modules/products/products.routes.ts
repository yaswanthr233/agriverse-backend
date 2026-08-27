import { Router } from 'express';
import { productController } from './products.controller';
import { authenticate } from '../../middleware/auth.middleware';
import { requireRole } from '../../middleware/role.middleware';
import { validateRequest } from '../../middleware/validation.middleware';
import { productRequestSchema } from './products.validation';
import { Role } from '../../common/constants';

const router = Router();

// Public routes
router.get('/', productController.getCatalog);
router.get('/:id', productController.getById);

// Seller authenticated routes
router.get('/my', authenticate, requireRole(Role.SELLER, Role.ADMIN), productController.getMyProducts);
router.post('/', authenticate, requireRole(Role.SELLER, Role.ADMIN), validateRequest({ body: productRequestSchema }), productController.createProduct);
router.put('/:id', authenticate, requireRole(Role.SELLER, Role.ADMIN), validateRequest({ body: productRequestSchema }), productController.updateProduct);
router.delete('/:id', authenticate, requireRole(Role.SELLER, Role.ADMIN), productController.deleteProduct);

export default router;
