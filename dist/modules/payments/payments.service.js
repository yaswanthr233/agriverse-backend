"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.paymentService = exports.PaymentService = void 0;
const env_1 = require("../../config/env");
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
class PaymentService {
    getConfig() {
        return {
            razorpayEnabled: env_1.env.RAZORPAY_ENABLED,
            razorpayKeyId: env_1.env.RAZORPAY_ENABLED ? env_1.env.RAZORPAY_KEY_ID : null,
        };
    }
    async createRazorpayOrder(items) {
        const productIds = items.map((i) => BigInt(i.productId));
        const products = await database_1.prisma.product.findMany({
            where: { id: { in: productIds } },
        });
        const map = new Map();
        for (const p of products) {
            map.set(String(p.id), p);
        }
        let subtotal = 0;
        for (const item of items) {
            const p = map.get(String(item.productId));
            if (!p) {
                throw new errors_1.ResourceNotFoundError(`Product with ID ${item.productId} not found`);
            }
            subtotal += Number(p.price) * item.quantity;
        }
        const tax = Math.round(subtotal * constants_1.PRICING.TAX_RATE * 100) / 100;
        const shipping = subtotal >= constants_1.PRICING.FREE_SHIPPING_THRESHOLD ? 0 : constants_1.PRICING.SHIPPING_FEE;
        const total = subtotal + tax + shipping;
        const amountPaise = Math.round(total * 100);
        const mockOrderId = `order_${Date.now()}_${Math.random().toString(36).substring(2, 8)}`;
        return {
            razorpayOrderId: mockOrderId,
            keyId: env_1.env.RAZORPAY_KEY_ID || 'rzp_test_agriverse',
            currency: 'INR',
            amountPaise,
            subtotal,
            tax,
            shipping,
            total,
        };
    }
}
exports.PaymentService = PaymentService;
exports.paymentService = new PaymentService();
