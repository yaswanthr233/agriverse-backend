import { prisma } from '../config/database.js';
import { ResourceNotFoundError } from '../utils/errors.js';

export class FarmService {
  async getMyFarm(userId) {
    const farm = await prisma.farm.findUnique({
      where: { ownerId: userId },
    });

    if (!farm) {
      // Look up user to provide default farm profile
      const user = await prisma.user.findUnique({ where: { id: userId } });
      if (!user) throw new ResourceNotFoundError('User not found');

      return await prisma.farm.create({
        data: {
          ownerId: userId,
          farmName: `${user.fullName}'s Farm`,
          village: user.city || undefined,
          district: user.city || undefined,
          state: user.state || undefined,
          totalAreaAcres: 5.0,
          primaryActivity: 'Agriculture',
        },
      });
    }

    return farm;
  }

  async saveOrUpdateFarm(userId, data) {
    const existing = await prisma.farm.findUnique({
      where: { ownerId: userId },
    });

    if (existing) {
      return await prisma.farm.update({
        where: { ownerId: userId },
        data: {
          farmName: data.farmName.trim(),
          village: data.village?.trim() || null,
          district: data.district?.trim() || null,
          state: data.state?.trim() || null,
          totalAreaAcres: data.totalAreaAcres ?? null,
          primaryActivity: data.primaryActivity?.trim() || null,
          soilType: data.soilType?.trim() || null,
          hasIrrigation: data.hasIrrigation ?? null,
          imageUrl: data.imageUrl?.trim() || null,
        },
      });
    }

    return await prisma.farm.create({
      data: {
        ownerId: userId,
        farmName: data.farmName.trim(),
        village: data.village?.trim() || null,
        district: data.district?.trim() || null,
        state: data.state?.trim() || null,
        totalAreaAcres: data.totalAreaAcres ?? null,
        primaryActivity: data.primaryActivity?.trim() || null,
        soilType: data.soilType?.trim() || null,
        hasIrrigation: data.hasIrrigation ?? null,
        imageUrl: data.imageUrl?.trim() || null,
      },
    });
  }
}

export const farmService = new FarmService();
