import { prisma } from '../../config/database';
import { Role } from '../../common/constants';

export class VetService {
  async listVets() {
    const vets = await prisma.user.findMany({
      where: {
        role: Role.VETERINARIAN,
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

export const vetService = new VetService();
