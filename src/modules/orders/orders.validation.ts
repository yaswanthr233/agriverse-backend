import { z } from 'zod';
import { OrderStatus } from '../../common/constants';

export const placeOrderSchema = z.object({
  deliveryAddress: z.string().min(1, 'Delivery address is required'),
  items: z
    .array(
      z.object({
        productId: z.number().int().positive('Valid product ID is required'),
        quantity: z.number().int().positive('Quantity must be at least 1'),
      })
    )
    .min(1, 'At least one item is required in the order'),
  paymentMethod: z.string().optional().default('COD'),
  paymentRef: z.string().optional(),
  razorpayOrderId: z.string().optional(),
  razorpayPaymentId: z.string().optional(),
  razorpaySignature: z.string().optional(),
});

export const updateOrderStatusQuerySchema = z.object({
  status: z.nativeEnum(OrderStatus, { errorMap: () => ({ message: 'Invalid order status' }) }),
});
