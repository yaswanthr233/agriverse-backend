import { prisma } from '../config/database.js';
import { Role } from '../utils/constants.js';

export class VetService {
  async listVets() {
    const vets = await prisma.user.findMany({
      where: {
        role: { in: [Role.VETERINARIAN, 'veterinarian', 'Veterinarian'] },
        deletedAt: null,
        isActive: true,
      },
      orderBy: { fullName: 'asc' },
    });

    return vets.map((u) => ({
      id: Number(u.id),
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      city: u.city,
      state: u.state,
      avatarUrl: u.avatarUrl || null,
    }));
  }
}

export const vetService = new VetService();
