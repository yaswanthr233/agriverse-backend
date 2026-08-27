"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cropRequestSchema = void 0;
const zod_1 = require("zod");
const constants_1 = require("../../common/constants");
exports.cropRequestSchema = zod_1.z.object({
    cropName: zod_1.z.string().min(1, 'Crop name is required'),
    variety: zod_1.z.string().optional(),
    fieldAreaAcres: zod_1.z.number().positive().optional(),
    sowingDate: zod_1.z.string().optional(),
    expectedHarvestDate: zod_1.z.string().optional(),
    status: zod_1.z.nativeEnum(constants_1.CropStatus).default(constants_1.CropStatus.GROWING),
    notes: zod_1.z.string().optional(),
    expectedYieldKg: zod_1.z.number().positive().optional(),
});
