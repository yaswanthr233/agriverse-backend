"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminService = exports.AdminService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
class AdminService {
    async getDashboardStats() {
        const [totalUsers, activeUsersCount, users, allOrders, allProducts,] = await Promise.all([
            database_1.prisma.user.count(),
            database_1.prisma.user.count({ where: { isActive: true, deletedAt: null } }),
            database_1.prisma.user.findMany({ where: { deletedAt: null }, select: { role: true, isVerified: true } }),
            database_1.prisma.order.findMany({
                include: { buyer: true, items: { include: { product: { include: { seller: true } } } } },
                orderBy: { createdAt: 'desc' },
            }),
            database_1.prisma.product.findMany({
                include: { seller: true },
                orderBy: { createdAt: 'desc' },
            }),
        ]);
        const usersByRole = {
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
        const ordersByStatus = {};
        for (const status of Object.values(constants_1.OrderStatus)) {
            ordersByStatus[status] = 0;
        }
        let totalRevenue = 0;
        for (const o of allOrders) {
            if (ordersByStatus[o.status] !== undefined) {
                ordersByStatus[o.status]++;
            }
            if (o.status !== constants_1.OrderStatus.CANCELLED &&
                o.status !== constants_1.OrderStatus.RETURNED &&
                o.status !== constants_1.OrderStatus.REFUNDED) {
                totalRevenue += Number(o.totalAmount || 0);
            }
        }
        const activeProducts = allProducts.filter((p) => p.isActive).length;
        const totalProducts = allProducts.length;
        const recentUsersRaw = await database_1.prisma.user.findMany({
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
    async listUsers(role, search, page = 0, size = 20) {
        const skip = page * size;
        const where = {};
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
            database_1.prisma.user.count({ where }),
            database_1.prisma.user.findMany({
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
    async getUser(id) {
        const user = await database_1.prisma.user.findUnique({ where: { id } });
        if (!user)
            throw new errors_1.ResourceNotFoundError('User not found');
        return this.mapUser(user);
    }
    async setUserActive(id, active) {
        const user = await database_1.prisma.user.findUnique({ where: { id } });
        if (!user || user.deletedAt !== null) {
            throw new errors_1.ResourceNotFoundError('User not found');
        }
        const updated = await database_1.prisma.user.update({
            where: { id },
            data: { isActive: active },
        });
        return this.mapUser(updated);
    }
    async listSellers() {
        const sellers = await database_1.prisma.user.findMany({
            where: { role: constants_1.Role.SELLER, deletedAt: null },
            orderBy: { createdAt: 'desc' },
        });
        return sellers.map(this.mapUser);
    }
    async listProducts(category, active, search, page = 0, size = 20) {
        const skip = page * size;
        const where = {};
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
            database_1.prisma.product.count({ where }),
            database_1.prisma.product.findMany({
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
    async getProduct(id) {
        const p = await database_1.prisma.product.findUnique({
            where: { id },
            include: { seller: true },
        });
        if (!p)
            throw new errors_1.ResourceNotFoundError('Product not found');
        return this.mapProduct(p);
    }
    async setProductActive(id, active) {
        const p = await database_1.prisma.product.findUnique({ where: { id } });
        if (!p)
            throw new errors_1.ResourceNotFoundError('Product not found');
        const updated = await database_1.prisma.product.update({
            where: { id },
            data: { isActive: active },
            include: { seller: true },
        });
        return this.mapProduct(updated);
    }
    async listOrders(status, search, page = 0, size = 20) {
        const skip = page * size;
        const where = {};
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
            database_1.prisma.order.count({ where }),
            database_1.prisma.order.findMany({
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
    async getOrder(id) {
        const o = await database_1.prisma.order.findUnique({
            where: { id },
            include: { buyer: true, items: { include: { product: { include: { seller: true } } } } },
        });
        if (!o)
            throw new errors_1.ResourceNotFoundError('Order not found');
        return this.mapOrder(o);
    }
    async restoreUser(id) {
        const user = await database_1.prisma.user.findUnique({ where: { id } });
        if (!user)
            throw new errors_1.ResourceNotFoundError(`User not found: ${id}`);
        const updated = await database_1.prisma.user.update({
            where: { id },
            data: { deletedAt: null, isActive: true },
        });
        return this.mapUser(updated);
    }
    async deleteUser(id) {
        const user = await database_1.prisma.user.findUnique({ where: { id } });
        if (!user)
            throw new errors_1.ResourceNotFoundError(`User not found: ${id}`);
        await database_1.prisma.user.update({
            where: { id },
            data: { deletedAt: new Date(), isActive: false },
        });
    }
    mapUser(u) {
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
    mapProduct(p) {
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
    mapOrder(o) {
        let sellerName = null;
        let sellerEmail = null;
        if (o.items && o.items.length > 0) {
            sellerName = o.items[0].product?.seller?.fullName || null;
            sellerEmail = o.items[0].product?.seller?.email || null;
        }
        const items = (o.items || []).map((i) => ({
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
exports.AdminService = AdminService;
exports.adminService = new AdminService();
