import { Router } from 'express';
import { z } from 'zod';
import { productController } from '../controllers/products.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { requireRole } from '../middleware/role.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { Role } from '../utils/constants.js';

const router = Router();

const productSchema = z.object({
  name: z.string().min(1, 'Product name is required'),
  description: z.string().optional(),
  price: z.number().positive('Price must be greater than zero'),
  category: z.enum([
    'SEEDS',
    'FERTILIZERS',
    'PESTICIDES',
    'TOOLS_EQUIPMENT',
    'IRRIGATION',
    'ANIMAL_FEED',
    'ORGANIC',
    'MACHINERY',
    'OTHER',
  ]),
  stock: z.number().int().nonnegative('Stock cannot be negative').optional(),
  unit: z.string().optional(),
  imageUrl: z.string().optional(),
  brand: z.string().optional(),
  isActive: z.boolean().optional(),
});

router.get('/', (req, res, next) => productController.getCatalog(req, res, next));

router.get(
  '/my',
  authenticate,
  requireRole(Role.SELLER),
  (req, res, next) => productController.getMyProducts(req, res, next)
);

router.get('/:id', (req, res, next) => productController.getById(req, res, next));

router.post(
  '/',
  authenticate,
  requireRole(Role.SELLER),
  validateRequest({ body: productSchema }),
  (req, res, next) => productController.createProduct(req, res, next)
);

router.put(
  '/:id',
  authenticate,
  requireRole(Role.SELLER),
  validateRequest({ body: productSchema.partial() }),
  (req, res, next) => productController.updateProduct(req, res, next)
);

router.delete(
  '/:id',
  authenticate,
  requireRole(Role.SELLER),
  (req, res, next) => productController.deleteProduct(req, res, next)
);

export default router;
