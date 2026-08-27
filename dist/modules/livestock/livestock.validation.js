"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.livestockRequestSchema = void 0;
const zod_1 = require("zod");
exports.livestockRequestSchema = zod_1.z.object({
    name: zod_1.z.string().min(1, 'Livestock name is required'),
    breed: zod_1.z.string().min(1, 'Breed is required'),
    age: zod_1.z.string().optional(),
    weightKg: zod_1.z.number().positive().optional(),
    healthStatus: zod_1.z.string().optional(),
    milkYield: zod_1.z.string().optional(),
    vaccinated: zod_1.z.boolean().optional(),
    certified: zod_1.z.boolean().optional(),
    forSale: zod_1.z.boolean().optional(),
    price: zod_1.z.number().nonnegative().optional(),
    location: zod_1.z.string().optional(),
    imageUrl: zod_1.z.string().optional(),
    notes: zod_1.z.string().optional(),
});
