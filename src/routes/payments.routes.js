import { Router } from 'express';
import { z } from 'zod';
import { paymentController } from '../controllers/payments.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';

const router = Router();

const createOrderSchema = z.object({
  items: z
    .array(
      z.object({
        productId: z.union([z.string(), z.number()]),
        quantity: z.number().int().positive(),
      })
    )
    .min(1, 'At least 1 item is required'),
});

router.get('/config', (req, res, next) => paymentController.getConfig(req, res, next));

router.post(
  '/create-order',
  authenticate,
  validateRequest({ body: createOrderSchema }),
  (req, res, next) => paymentController.createRazorpayOrder(req, res, next)
);

export default router;
