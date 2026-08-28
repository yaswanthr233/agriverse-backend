import { prisma } from '../config/database.js';
import { ResourceNotFoundError, ForbiddenError } from '../utils/errors.js';

export class CropService {
  async getMyCrops(farmerId) {
    return await prisma.crop.findMany({
      where: { farmerId },
      orderBy: { createdAt: 'desc' },
    });
  }

  async addCrop(farmerId, data) {
    return await prisma.crop.create({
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
    const crop = await prisma.crop.findUnique({ where: { id: cropId } });
    if (!crop) {
      throw new ResourceNotFoundError('Crop not found');
    }
    if (crop.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to modify this crop');
    }

    return await prisma.crop.update({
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
    const crop = await prisma.crop.findUnique({ where: { id: cropId } });
    if (!crop) {
      throw new ResourceNotFoundError('Crop not found');
    }
    if (crop.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to delete this crop');
    }

    await prisma.crop.delete({ where: { id: cropId } });
  }
}

export const cropService = new CropService();
