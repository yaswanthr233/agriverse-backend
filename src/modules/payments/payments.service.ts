import { env } from '../../config/env';
import { prisma } from '../../config/database';
import { ResourceNotFoundError } from '../../common/errors';
import { PRICING } from '../../common/constants';

export class PaymentService {
  getConfig() {
    return {
      razorpayEnabled: env.RAZORPAY_ENABLED,
      razorpayKeyId: env.RAZORPAY_ENABLED ? env.RAZORPAY_KEY_ID : null,
    };
  }

  async createRazorpayOrder(items: { productId: number; quantity: number }[]) {
    const productIds = items.map((i) => BigInt(i.productId));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
    });

    const map = new Map<string, (typeof products)[0]>();
    for (const p of products) {
      map.set(String(p.id), p);
    }

    let subtotal = 0;
    for (const item of items) {
      const p = map.get(String(item.productId));
      if (!p) {
        throw new ResourceNotFoundError(`Product with ID ${item.productId} not found`);
      }
      subtotal += Number(p.price) * item.quantity;
    }

    const tax = Math.round(subtotal * PRICING.TAX_RATE * 100) / 100;
    const shipping = subtotal >= PRICING.FREE_SHIPPING_THRESHOLD ? 0 : PRICING.SHIPPING_FEE;
    const total = subtotal + tax + shipping;
    const amountPaise = Math.round(total * 100);

    const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;

    return {
      razorpayOrderId: mockOrderId,
      keyId: env.RAZORPAY_KEY_ID || 'rzp_test_agriverse',
      currency: 'INR',
      amountPaise,
      subtotal,
      tax,
      shipping,
      total,
    };
  }
}

export const paymentService = new PaymentService();
