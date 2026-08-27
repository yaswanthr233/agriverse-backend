import { prisma } from '../../config/database';
import { ResourceNotFoundError } from '../../common/errors';

export class FarmService {
  async getMyFarm(userId: bigint) {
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

  async saveOrUpdateFarm(
    userId: bigint,
    data: {
      farmName: string;
      village?: string;
      district?: string;
      state?: string;
      totalAreaAcres?: number;
      primaryActivity?: string;
      soilType?: string;
      hasIrrigation?: boolean;
      imageUrl?: string;
    }
  ) {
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
