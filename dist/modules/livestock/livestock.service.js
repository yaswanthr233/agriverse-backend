"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.livestockService = exports.LivestockService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
class LivestockService {
    async getMyLivestock(farmerId) {
        const list = await database_1.prisma.livestock.findMany({
            where: { farmerId },
            include: { farmer: { select: { fullName: true, phone: true, email: true } } },
            orderBy: { createdAt: 'desc' },
        });
        return list.map(this.mapLivestock);
    }
    async getMarketplace(page = 0, size = 10) {
        const skip = page * size;
        const [total, items] = await Promise.all([
            database_1.prisma.livestock.count({ where: { forSale: true } }),
            database_1.prisma.livestock.findMany({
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
    async getById(id) {
        const item = await database_1.prisma.livestock.findUnique({
            where: { id },
            include: { farmer: { select: { fullName: true, phone: true, email: true } } },
        });
        if (!item) {
            throw new errors_1.ResourceNotFoundError('Livestock not found');
        }
        return this.mapLivestock(item);
    }
    async addLivestock(farmerId, data) {
        const item = await database_1.prisma.livestock.create({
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
    async updateLivestock(farmerId, id, data) {
        const existing = await database_1.prisma.livestock.findUnique({ where: { id } });
        if (!existing) {
            throw new errors_1.ResourceNotFoundError('Livestock not found');
        }
        if (existing.farmerId !== farmerId) {
            throw new errors_1.ForbiddenError('You do not have permission to modify this livestock');
        }
        const updated = await database_1.prisma.livestock.update({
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
    async deleteLivestock(farmerId, id) {
        const existing = await database_1.prisma.livestock.findUnique({ where: { id } });
        if (!existing) {
            throw new errors_1.ResourceNotFoundError('Livestock not found');
        }
        if (existing.farmerId !== farmerId) {
            throw new errors_1.ForbiddenError('You do not have permission to delete this livestock');
        }
        await database_1.prisma.livestock.delete({ where: { id } });
    }
    mapLivestock(item) {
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
exports.LivestockService = LivestockService;
exports.livestockService = new LivestockService();
