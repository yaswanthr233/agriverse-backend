"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productRequestSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.productRequestSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Product name is required'),
    description: zod_1.z.string().optional(),
    price: zod_1.z.number().positive('Price must be greater than zero'),
    category: zod_1.z.nativeEnum(constants_1.ProductCategory, { errorMap: () => ({ message: 'Invalid product category' }) }),
    stock: zod_1.z.number().int().nonnegative('Stock cannot be negative').default(0),
    unit: zod_1.z.string().optional(),
    imageUrl: zod_1.z.string().optional(),
    brand: zod_1.z.string().optional(),
    isActive: zod_1.z.boolean().optional().default(true),
});
