"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.farmService = exports.FarmService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
class FarmService {
    async getMyFarm(userId) {
        const farm = await database_1.prisma.farm.findUnique({
            where: { ownerId: userId },
        });
        if (!farm) {
            // Look up user to provide default farm profile
            const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
            if (!user)
                throw new errors_1.ResourceNotFoundError('User not found');
            return await database_1.prisma.farm.create({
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
        const existing = await database_1.prisma.farm.findUnique({
            where: { ownerId: userId },
        });
        if (existing) {
            return await database_1.prisma.farm.update({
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
        return await database_1.prisma.farm.create({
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
exports.FarmService = FarmService;
exports.farmService = new FarmService();
