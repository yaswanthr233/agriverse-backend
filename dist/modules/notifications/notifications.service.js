"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationService = exports.NotificationService = void 0;
const database_1 = require("../../config/database");
const constants_1 = require("../../common/constants");
class NotificationService {
    async getNotificationsForUser(userId) {
        const user = await database_1.prisma.user.findUnique({ where: { id: userId } });
        if (!user)
            return [];
        const readMarkers = await database_1.prisma.notificationReadMarker.findMany({
            where: { userId },
            select: { notificationKey: true },
        });
        const readKeys = new Set(readMarkers.map((m) => m.notificationKey));
        const notifications = [];
        if (user.role === constants_1.Role.FARMER) {
            const orders = await database_1.prisma.order.findMany({
                where: { buyerId: userId },
                take: 8,
                orderBy: { createdAt: 'desc' },
            });
            for (const o of orders) {
                notifications.push(this.fromOrder(o, readKeys));
            }
            const appts = await database_1.prisma.appointment.findMany({
                where: { farmerId: userId },
                take: 5,
                orderBy: { scheduledAt: 'desc' },
            });
            for (const a of appts) {
                notifications.push(this.fromAppointment(a, readKeys));
            }
        }
        else if (user.role === constants_1.Role.VETERINARIAN) {
            const appts = await database_1.prisma.appointment.findMany({
                where: { vetId: userId },
                take: 10,
                orderBy: { scheduledAt: 'asc' },
            });
            for (const a of appts) {
                notifications.push(this.fromAppointment(a, readKeys));
            }
        }
        else if (user.role === constants_1.Role.SELLER) {
            const orders = await database_1.prisma.order.findMany({
                where: { items: { some: { product: { sellerId: userId } } } },
                take: 8,
                orderBy: { createdAt: 'desc' },
            });
            for (const o of orders) {
                notifications.push(this.fromOrder(o, readKeys));
            }
        }
        else if (user.role === constants_1.Role.DELIVERY_PARTNER) {
            const orders = await database_1.prisma.order.findMany({
                where: {
                    status: { in: ['SHIPPED', 'OUT_FOR_DELIVERY', 'DELIVERED'] },
                },
                take: 8,
                orderBy: { createdAt: 'desc' },
            });
            for (const o of orders) {
                notifications.push(this.fromOrder(o, readKeys));
            }
        }
        return notifications.sort((a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime());
    }
    async markAsRead(userId, notificationKey) {
        const existing = await database_1.prisma.notificationReadMarker.findUnique({
            where: {
                userId_notificationKey: {
                    userId,
                    notificationKey,
                },
            },
        });
        if (!existing) {
            await database_1.prisma.notificationReadMarker.create({
                data: {
                    userId,
                    notificationKey,
                },
            });
        }
    }
    async markAllAsRead(userId) {
        const notifications = await this.getNotificationsForUser(userId);
        let marked = 0;
        for (const n of notifications) {
            if (!n.read) {
                await this.markAsRead(userId, n.id);
                marked++;
            }
        }
        return marked;
    }
    fromOrder(o, readKeys) {
        const id = `order-${o.id}`;
        const autoRead = o.status === 'DELIVERED' || o.status === 'CANCELLED';
        const active = o.status === 'SHIPPED' ||
            o.status === 'OUT_FOR_DELIVERY' ||
            o.status === 'PENDING' ||
            o.status === 'CONFIRMED';
        return {
            id,
            type: 'order',
            title: `Order ${o.status.replace(/_/g, ' ')}`,
            message: `Order #${o.id} — ₹${o.totalAmount}`,
            read: readKeys.has(id) || autoRead,
            createdAt: o.updatedAt || o.createdAt,
            link: `/order-tracking/${o.id}`,
            icon: 'ShoppingCart',
            priority: active ? 'high' : 'normal',
        };
    }
    fromAppointment(a, readKeys) {
        const id = `apt-${a.id}`;
        const autoRead = a.status === 'COMPLETED' || a.status === 'CANCELLED';
        const pending = a.status === 'PENDING';
        return {
            id,
            type: 'livestock',
            title: `Vet visit — ${a.status}`,
            message: `${a.animalDescription || 'Appointment'} scheduled at ${a.scheduledAt}`,
            read: readKeys.has(id) || autoRead,
            createdAt: a.scheduledAt,
            link: '/vet/appointments',
            icon: 'Stethoscope',
            priority: pending ? 'high' : 'normal',
        };
    }
}
exports.NotificationService = NotificationService;
exports.notificationService = new NotificationService();
