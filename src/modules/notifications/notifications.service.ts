import { prisma } from '../../config/database';
import { ResourceNotFoundError } from '../../common/errors';
import { Role } from '../../common/constants';

export class NotificationService {
  async getNotificationsForUser(userId: bigint) {
    const user = await prisma.user.findUnique({ where: { id: userId } });
    if (!user) return [];

    const readMarkers = await prisma.notificationReadMarker.findMany({
      where: { userId },
      select: { notificationKey: true },
    });
    const readKeys = new Set(readMarkers.map((m) => m.notificationKey));

    const notifications: any[] = [];

    if (user.role === Role.FARMER) {
      const orders = await prisma.order.findMany({
        where: { buyerId: userId },
        take: 8,
        orderBy: { createdAt: 'desc' },
      });
      for (const o of orders) {
        notifications.push(this.fromOrder(o, readKeys));
      }

      const appts = await prisma.appointment.findMany({
        where: { farmerId: userId },
        take: 5,
        orderBy: { scheduledAt: 'desc' },
      });
      for (const a of appts) {
        notifications.push(this.fromAppointment(a, readKeys));
      }
    } else if (user.role === Role.VETERINARIAN) {
      const appts = await prisma.appointment.findMany({
        where: { vetId: userId },
        take: 10,
        orderBy: { scheduledAt: 'asc' },
      });
      for (const a of appts) {
        notifications.push(this.fromAppointment(a, readKeys));
      }
    } else if (user.role === Role.SELLER) {
      const orders = await prisma.order.findMany({
        where: { items: { some: { product: { sellerId: userId } } } },
        take: 8,
        orderBy: { createdAt: 'desc' },
      });
      for (const o of orders) {
        notifications.push(this.fromOrder(o, readKeys));
      }
    } else if (user.role === Role.DELIVERY_PARTNER) {
      const orders = await prisma.order.findMany({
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

    return notifications.sort(
      (a, b) => new Date(b.createdAt).getTime() - new Date(a.createdAt).getTime()
    );
  }

  async markAsRead(userId: bigint, notificationKey: string) {
    const existing = await prisma.notificationReadMarker.findUnique({
      where: {
        userId_notificationKey: {
          userId,
          notificationKey,
        },
      },
    });

    if (!existing) {
      await prisma.notificationReadMarker.create({
        data: {
          userId,
          notificationKey,
        },
      });
    }
  }

  async markAllAsRead(userId: bigint) {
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

  private fromOrder(o: any, readKeys: Set<string>) {
    const id = `order-${o.id}`;
    const autoRead = o.status === 'DELIVERED' || o.status === 'CANCELLED';
    const active =
      o.status === 'SHIPPED' ||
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

  private fromAppointment(a: any, readKeys: Set<string>) {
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

export const notificationService = new NotificationService();
