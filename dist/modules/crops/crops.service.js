"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cropService = exports.CropService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
class CropService {
    async getMyCrops(farmerId) {
        return await database_1.prisma.crop.findMany({
            where: { farmerId },
            orderBy: { createdAt: 'desc' },
        });
    }
    async addCrop(farmerId, data) {
        return await database_1.prisma.crop.create({
            data: {
                farmerId,
                cropName: data.cropName.trim(),
                variety: data.variety?.trim() || null,
                fieldAreaAcres: data.fieldAreaAcres ?? null,
                sowingDate: data.sowingDate ? new Date(data.sowingDate) : null,
                expectedHarvestDate: data.expectedHarvestDate ? new Date(data.expectedHarvestDate) : null,
                status: data.status || 'GROWING',
                notes: data.notes?.trim() || null,
                expectedYieldKg: data.expectedYieldKg ?? null,
            },
        });
    }
    async updateCrop(farmerId, cropId, data) {
        const crop = await database_1.prisma.crop.findUnique({ where: { id: cropId } });
        if (!crop) {
            throw new errors_1.ResourceNotFoundError('Crop not found');
        }
        if (crop.farmerId !== farmerId) {
            throw new errors_1.ForbiddenError('You do not have permission to modify this crop');
        }
        return await database_1.prisma.crop.update({
            where: { id: cropId },
            data: {
                cropName: data.cropName ? data.cropName.trim() : crop.cropName,
                variety: data.variety !== undefined ? data.variety?.trim() || null : crop.variety,
                fieldAreaAcres: data.fieldAreaAcres !== undefined ? data.fieldAreaAcres : crop.fieldAreaAcres,
                sowingDate: data.sowingDate ? new Date(data.sowingDate) : crop.sowingDate,
                expectedHarvestDate: data.expectedHarvestDate ? new Date(data.expectedHarvestDate) : crop.expectedHarvestDate,
                status: data.status || crop.status,
                notes: data.notes !== undefined ? data.notes?.trim() || null : crop.notes,
                expectedYieldKg: data.expectedYieldKg !== undefined ? data.expectedYieldKg : crop.expectedYieldKg,
            },
        });
    }
    async deleteCrop(farmerId, cropId) {
        const crop = await database_1.prisma.crop.findUnique({ where: { id: cropId } });
        if (!crop) {
            throw new errors_1.ResourceNotFoundError('Crop not found');
        }
        if (crop.farmerId !== farmerId) {
            throw new errors_1.ForbiddenError('You do not have permission to delete this crop');
        }
        await database_1.prisma.crop.delete({ where: { id: cropId } });
    }
}
exports.CropService = CropService;
exports.cropService = new CropService();
