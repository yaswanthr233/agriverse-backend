import { prisma } from '../../config/database';
import { ResourceNotFoundError } from '../../common/errors';
import { OrderStatus, Role } from '../../common/constants';

export class AdminService {
  async getDashboardStats() {
    const [
      totalUsers,
      activeUsersCount,
      users,
      allOrders,
      allProducts,
    ] = await Promise.all([
      prisma.user.count(),
      prisma.user.count({ where: { isActive: true, deletedAt: null } }),
      prisma.user.findMany({ where: { deletedAt: null }, select: { role: true, isVerified: true } }),
      prisma.order.findMany({
        include: { buyer: true, items: { include: { product: { include: { seller: true } } } } },
        orderBy: { createdAt: 'desc' },
      }),
      prisma.product.findMany({
        include: { seller: true },
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    const usersByRole: Record<string, number> = {
      FARMER: 0,
      SELLER: 0,
      ADMIN: 0,
      VETERINARIAN: 0,
      DELIVERY_PARTNER: 0,
    };
    let pendingVerification = 0;

    for (const u of users) {
      if (usersByRole[u.role] !== undefined) {
        usersByRole[u.role]++;
      }
      if (!u.isVerified) {
        pendingVerification++;
      }
    }

    const ordersByStatus: Record<string, number> = {};
    for (const status of Object.values(OrderStatus)) {
      ordersByStatus[status] = 0;
    }

    let totalRevenue = 0;
    for (const o of allOrders) {
      if (ordersByStatus[o.status] !== undefined) {
        ordersByStatus[o.status]++;
      }
      if (
        o.status !== OrderStatus.CANCELLED &&
        o.status !== OrderStatus.RETURNED &&
        o.status !== OrderStatus.REFUNDED
      ) {
        totalRevenue += Number(o.totalAmount || 0);
      }
    }

    const activeProducts = allProducts.filter((p) => p.isActive).length;
    const totalProducts = allProducts.length;

    const recentUsersRaw = await prisma.user.findMany({
      where: { deletedAt: null },
      take: 6,
      orderBy: { createdAt: 'desc' },
    });

    const recentUsers = recentUsersRaw.map(this.mapUser);
    const recentOrders = allOrders.slice(0, 6).map(this.mapOrder);
    const featuredProducts = allProducts.slice(0, 6).map(this.mapProduct);

    return {
      totalUsers,
      activeUsers: activeUsersCount,
      suspendedUsers: totalUsers - activeUsersCount,
      pendingVerification,
      usersByRole,
      totalOrders: allOrders.length,
      totalRevenue,
      ordersByStatus,
      totalProducts,
      activeProducts,
      inactiveProducts: totalProducts - activeProducts,
      recentUsers,
      recentOrders,
      featuredProducts,
    };
  }

  async listUsers(role?: Role, search?: string, page = 0, size = 20) {
    const skip = page * size;
    const where: any = {};

    if (role) {
      where.role = role;
    }

    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { fullName: { contains: q, mode: 'insensitive' } },
        { email: { contains: q, mode: 'insensitive' } },
        { phone: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.user.count({ where }),
      prisma.user.findMany({
        where,
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      content: items.map(this.mapUser),
      totalElements: total,
      totalPages: Math.ceil(total / size) || 1,
      size,
      number: page,
    };
  }

  async getUser(id: bigint) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new ResourceNotFoundError('User not found');
    return this.mapUser(user);
  }

  async setUserActive(id: bigint, active: boolean) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user || user.deletedAt !== null) {
      throw new ResourceNotFoundError('User not found');
    }

    const updated = await prisma.user.update({
      where: { id },
      data: { isActive: active },
    });

    return this.mapUser(updated);
  }

  async listSellers() {
    const sellers = await prisma.user.findMany({
      where: { role: Role.SELLER, deletedAt: null },
      orderBy: { createdAt: 'desc' },
    });
    return sellers.map(this.mapUser);
  }

  async listProducts(category?: string, active?: boolean, search?: string, page = 0, size = 20) {
    const skip = page * size;
    const where: any = {};

    if (category) {
      where.category = category.toUpperCase();
    }
    if (active !== undefined) {
      where.isActive = active;
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { name: { contains: q, mode: 'insensitive' } },
        { description: { contains: q, mode: 'insensitive' } },
        { brand: { contains: q, mode: 'insensitive' } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.product.count({ where }),
      prisma.product.findMany({
        where,
        include: { seller: true },
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      content: items.map(this.mapProduct),
      totalElements: total,
      totalPages: Math.ceil(total / size) || 1,
      size,
      number: page,
    };
  }

  async getProduct(id: bigint) {
    const p = await prisma.product.findUnique({
      where: { id },
      include: { seller: true },
    });
    if (!p) throw new ResourceNotFoundError('Product not found');
    return this.mapProduct(p);
  }

  async setProductActive(id: bigint, active: boolean) {
    const p = await prisma.product.findUnique({ where: { id } });
    if (!p) throw new ResourceNotFoundError('Product not found');

    const updated = await prisma.product.update({
      where: { id },
      data: { isActive: active },
      include: { seller: true },
    });

    return this.mapProduct(updated);
  }

  async listOrders(status?: OrderStatus, search?: string, page = 0, size = 20) {
    const skip = page * size;
    const where: any = {};

    if (status) {
      where.status = status;
    }
    if (search && search.trim()) {
      const q = search.trim();
      where.OR = [
        { buyer: { fullName: { contains: q, mode: 'insensitive' } } },
        { buyer: { email: { contains: q, mode: 'insensitive' } } },
      ];
    }

    const [total, items] = await Promise.all([
      prisma.order.count({ where }),
      prisma.order.findMany({
        where,
        include: { buyer: true, items: { include: { product: { include: { seller: true } } } } },
        skip,
        take: size,
        orderBy: { createdAt: 'desc' },
      }),
    ]);

    return {
      content: items.map(this.mapOrder),
      totalElements: total,
      totalPages: Math.ceil(total / size) || 1,
      size,
      number: page,
    };
  }

  async getOrder(id: bigint) {
    const o = await prisma.order.findUnique({
      where: { id },
      include: { buyer: true, items: { include: { product: { include: { seller: true } } } } },
    });
    if (!o) throw new ResourceNotFoundError('Order not found');
    return this.mapOrder(o);
  }

  async restoreUser(id: bigint) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new ResourceNotFoundError(`User not found: ${id}`);

    const updated = await prisma.user.update({
      where: { id },
      data: { deletedAt: null, isActive: true },
    });
    return this.mapUser(updated);
  }

  async deleteUser(id: bigint) {
    const user = await prisma.user.findUnique({ where: { id } });
    if (!user) throw new ResourceNotFoundError(`User not found: ${id}`);

    await prisma.user.update({
      where: { id },
      data: { deletedAt: new Date(), isActive: false },
    });
  }

  private mapUser(u: any) {
    return {
      id: u.id,
      fullName: u.fullName,
      email: u.email,
      phone: u.phone,
      role: u.role,
      city: u.city,
      state: u.state,
      isActive: u.isActive,
      isVerified: u.isVerified,
      avatarUrl: u.avatarUrl,
      createdAt: u.createdAt,
      updatedAt: u.updatedAt,
      deletedAt: u.deletedAt,
    };
  }

  private mapProduct(p: any) {
    return {
      id: p.id,
      name: p.name,
      description: p.description,
      price: Number(p.price),
      category: p.category,
      categoryLabel: p.category ? p.category.replace(/_/g, ' ') : '',
      stock: p.stock,
      unit: p.unit,
      imageUrl: p.imageUrl,
      brand: p.brand,
      isActive: p.isActive,
      sellerName: p.seller?.fullName || null,
      sellerEmail: p.seller?.email || null,
      createdAt: p.createdAt,
      updatedAt: p.updatedAt,
    };
  }

  private mapOrder(o: any) {
    let sellerName: string | null = null;
    let sellerEmail: string | null = null;
    if (o.items && o.items.length > 0) {
      sellerName = o.items[0].product?.seller?.fullName || null;
      sellerEmail = o.items[0].product?.seller?.email || null;
    }

    const items = (o.items || []).map((i: any) => ({
      productId: i.product?.id || i.productId,
      productName: i.product?.name || 'Product',
      quantity: i.quantity,
      unitPrice: Number(i.unitPrice),
      subtotal: Number(i.subtotal),
    }));

    return {
      id: o.id,
      status: o.status,
      totalAmount: Number(o.totalAmount),
      deliveryAddress: o.deliveryAddress,
      paymentRef: o.paymentRef,
      buyerName: o.buyer?.fullName || null,
      buyerEmail: o.buyer?.email || null,
      sellerName,
      sellerEmail,
      itemCount: items.length,
      items,
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  }
}

export const adminService = new AdminService();
