import { prisma } from '../../config/database';
import { ResourceNotFoundError, ForbiddenError } from '../../common/errors';

export class LivestockService {
  async getMyLivestock(farmerId: bigint) {
    const list = await prisma.livestock.findMany({
      where: { farmerId },
      include: { farmer: { select: { fullName: true, phone: true, email: true } } },
      orderBy: { createdAt: 'desc' },
    });
    return list.map(this.mapLivestock);
  }

  async getMarketplace(page = 0, size = 10) {
    const skip = page * size;
    const [total, items] = await Promise.all([
      prisma.livestock.count({ where: { forSale: true } }),
      prisma.livestock.findMany({
        where: { forSale: true },
        include: { farmer: { select: { fullName: true, phone: true, email: true } } },
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      content: items.map(this.mapLivestock),
      totalElements: total,
      totalPages: Math.ceil(total / size) || 1,
      size,
      number: page,
    };
  }

  async getById(id: bigint) {
    const item = await prisma.livestock.findUnique({
      where: { id },
      include: { farmer: { select: { fullName: true, phone: true, email: true } } },
    });
    if (!item) {
      throw new ResourceNotFoundError('Livestock not found');
    }
    return this.mapLivestock(item);
  }

  async addLivestock(farmerId: bigint, data: any) {
    const item = await prisma.livestock.create({
      data: {
        farmerId,
        name: data.name.trim(),
        breed: data.breed.trim(),
        age: data.age?.trim() || null,
        weightKg: data.weightKg ?? null,
        healthStatus: data.healthStatus?.trim() || null,
        milkYield: data.milkYield?.trim() || null,
        vaccinated: data.vaccinated ?? null,
        certified: data.certified ?? null,
        forSale: data.forSale ?? false,
        price: data.price !== undefined ? data.price : null,
        location: data.location?.trim() || null,
        imageUrl: data.imageUrl?.trim() || null,
        notes: data.notes?.trim() || null,
      },
      include: { farmer: { select: { fullName: true, phone: true, email: true } } },
    });
    return this.mapLivestock(item);
  }

  async updateLivestock(farmerId: bigint, id: bigint, data: any) {
    const existing = await prisma.livestock.findUnique({ where: { id } });
    if (!existing) {
      throw new ResourceNotFoundError('Livestock not found');
    }
    if (existing.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to modify this livestock');
    }

    const updated = await prisma.livestock.update({
      where: { id },
      data: {
        name: data.name ? data.name.trim() : existing.name,
        breed: data.breed ? data.breed.trim() : existing.breed,
        age: data.age !== undefined ? data.age?.trim() || null : existing.age,
        weightKg: data.weightKg !== undefined ? data.weightKg : existing.weightKg,
        healthStatus: data.healthStatus !== undefined ? data.healthStatus?.trim() || null : existing.healthStatus,
        milkYield: data.milkYield !== undefined ? data.milkYield?.trim() || null : existing.milkYield,
        vaccinated: data.vaccinated !== undefined ? data.vaccinated : existing.vaccinated,
        certified: data.certified !== undefined ? data.certified : existing.certified,
        forSale: data.forSale !== undefined ? data.forSale : existing.forSale,
        price: data.price !== undefined ? data.price : existing.price,
        location: data.location !== undefined ? data.location?.trim() || null : existing.location,
        imageUrl: data.imageUrl !== undefined ? data.imageUrl?.trim() || null : existing.imageUrl,
        notes: data.notes !== undefined ? data.notes?.trim() || null : existing.notes,
      },
      include: { farmer: { select: { fullName: true, phone: true, email: true } } },
    });
    return this.mapLivestock(updated);
  }

  async deleteLivestock(farmerId: bigint, id: bigint) {
    const existing = await prisma.livestock.findUnique({ where: { id } });
    if (!existing) {
      throw new ResourceNotFoundError('Livestock not found');
    }
    if (existing.farmerId !== farmerId) {
      throw new ForbiddenError('You do not have permission to delete this livestock');
    }
    await prisma.livestock.delete({ where: { id } });
  }

  private mapLivestock(item: any) {
    return {
      id: item.id,
      name: item.name,
      breed: item.breed,
      age: item.age,
      weightKg: item.weightKg,
      healthStatus: item.healthStatus,
      milkYield: item.milkYield,
      vaccinated: item.vaccinated,
      certified: item.certified,
      forSale: item.forSale,
      price: item.price ? Number(item.price) : null,
      location: item.location,
      imageUrl: item.imageUrl,
      notes: item.notes,
      farmerName: item.farmer?.fullName || null,
      farmerPhone: item.farmer?.phone || null,
      createdAt: item.createdAt,
      updatedAt: item.updatedAt,
    };
  }
}

export const livestockService = new LivestockService();
