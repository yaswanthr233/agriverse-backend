"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.updateOrderStatusQuerySchema = exports.placeOrderSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.placeOrderSchema = zod_1.z.object({
    deliveryAddress: zod_1.z.string().min(1, 'Delivery address is required'),
    items: zod_1.z
        .array(zod_1.z.object({
        productId: zod_1.z.number().int().positive('Valid product ID is required'),
        quantity: zod_1.z.number().int().positive('Quantity must be at least 1'),
    }))
        .min(1, 'At least one item is required in the order'),
    paymentMethod: zod_1.z.string().optional().default('COD'),
    paymentRef: zod_1.z.string().optional(),
    razorpayOrderId: zod_1.z.string().optional(),
    razorpayPaymentId: zod_1.z.string().optional(),
    razorpaySignature: zod_1.z.string().optional(),
});
exports.updateOrderStatusQuerySchema = zod_1.z.object({
    status: zod_1.z.nativeEnum(constants_1.OrderStatus, { errorMap: () => ({ message: 'Invalid order status' }) }),
});
