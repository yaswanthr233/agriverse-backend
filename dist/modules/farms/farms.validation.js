"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.farmRequestSchema = void 0;
const zod_1 = require("zod");
exports.farmRequestSchema = zod_1.z.object({
    farmName: zod_1.z.string().min(1, 'Farm name is required'),
    village: zod_1.z.string().optional(),
    district: zod_1.z.string().optional(),
    state: zod_1.z.string().optional(),
    totalAreaAcres: zod_1.z.number().positive().optional(),
    primaryActivity: zod_1.z.string().optional(),
    soilType: zod_1.z.string().optional(),
    hasIrrigation: zod_1.z.boolean().optional(),
    imageUrl: zod_1.z.string().optional(),
});
