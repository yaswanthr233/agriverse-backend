"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vetService = exports.VetService = void 0;
const database_1 = require("../../config/database");
const constants_1 = require("../../common/constants");
class VetService {
    async listVets() {
        const vets = await database_1.prisma.user.findMany({
            where: {
                role: constants_1.Role.VETERINARIAN,
                deletedAt: null,
                isActive: true,
            },
            orderBy: { fullName: 'asc' },
        });
        return vets.map((u) => ({
            id: u.id,
            fullName: u.fullName,
            email: u.email,
            phone: u.phone,
            city: u.city,
            state: u.state,
        }));
    }
}
exports.VetService = VetService;
exports.vetService = new VetService();
