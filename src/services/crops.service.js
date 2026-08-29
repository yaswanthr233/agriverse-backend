import { prisma } from '../config/database.js';
import { ResourceNotFoundError, ForbiddenError } from '../utils/errors.js';

export class CropService {
  formatCrop(crop) {
    return {
      id: Number(crop.id),
      farmerId: Number(crop.farmerId),
      farmerEmail: crop.farmer?.email || '',
      cropName: crop.cropName,
      variety: crop.variety || null,
      fieldAreaAcres: crop.fieldAreaAcres !== null && crop.fieldAreaAcres !== undefined ? Number(crop.fieldAreaAcres) : null,
      sowingDate: crop.sowingDate ? crop.sowingDate.toISOString().split('T')[0] : null,
      expectedHarvestDate: crop.expectedHarvestDate ? crop.expectedHarvestDate.toISOString().split('T')[0] : null,
      status: crop.status,
      notes: crop.notes || null,
      expectedYieldKg: crop.expectedYieldKg !== null && crop.expectedYieldKg !== undefined ? Number(crop.expectedYieldKg) : null,
      createdAt: crop.createdAt ? crop.createdAt.toISOString() : new Date().toISOString(),
      updatedAt: crop.updatedAt ? crop.updatedAt.toISOString() : new Date().toISOString(),
    };
  }

  async getMyCrops(farmerId) {
    const crops = await prisma.crop.findMany({
      where: { farmerId },
      include: { farmer: { select: { email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return crops.map((c) => this.formatCrop(c));
  }

  async addCrop(farmerId, data) {
    const crop = await prisma.crop.create({
      data: {
        farmerId,
        cropName: data.cropName.trim(),
        variety: data.variety?.trim() || null,
        fieldAreaAcres:
          data.fieldAreaAcres !== undefined && data.fieldAreaAcres !== null
            ? Number(data.fieldAreaAcres)
            : null,
        sowingDate: data.sowingDate ? new Date(data.sowingDate) : null,
        expectedHarvestDate: data.expectedHarvestDate ? new Date(data.expectedHarvestDate) : null,
        status: data.status || 'GROWING',
        notes: data.notes?.trim() || null,
        expectedYieldKg:
          data.expectedYieldKg !== undefined && data.expectedYieldKg !== null
            ? Number(data.expectedYieldKg)
            : null,
      },
      include: { farmer: { select: { email: true } } },
    });
    return this.formatCrop(crop);
  }

  async updateCrop(farmerId, cropId, data) {
    const crop = await prisma.crop.findUnique({ where: { id: cropId } });
    if (!crop) {
      throw new ResourceNotFoundError('Crop not found');
    }
    if (crop.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to modify this crop');
    }

    const updated = await prisma.crop.update({
      where: { id: cropId },
      data: {
        cropName: data.cropName ? data.cropName.trim() : crop.cropName,
        variety: data.variety !== undefined ? data.variety?.trim() || null : crop.variety,
        fieldAreaAcres:
          data.fieldAreaAcres !== undefined
            ? data.fieldAreaAcres !== null
              ? Number(data.fieldAreaAcres)
              : null
            : crop.fieldAreaAcres,
        sowingDate:
          data.sowingDate !== undefined
            ? data.sowingDate
              ? new Date(data.sowingDate)
              : null
            : crop.sowingDate,
        expectedHarvestDate:
          data.expectedHarvestDate !== undefined
            ? data.expectedHarvestDate
              ? new Date(data.expectedHarvestDate)
              : null
            : crop.expectedHarvestDate,
        status: data.status || crop.status,
        notes: data.notes !== undefined ? data.notes?.trim() || null : crop.notes,
        expectedYieldKg:
          data.expectedYieldKg !== undefined
            ? data.expectedYieldKg !== null
              ? Number(data.expectedYieldKg)
              : null
            : crop.expectedYieldKg,
      },
      include: { farmer: { select: { email: true } } },
    });
    return this.formatCrop(updated);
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
