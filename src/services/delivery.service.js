import { prisma } from '../config/database.js';
import { BadRequestError, ResourceNotFoundError } from '../utils/errors.js';
import { OrderStatus } from '../utils/constants.js';

export class DeliveryService {
  async getAvailableOrders() {
    const orders = await prisma.order.findMany({
      where: { status: OrderStatus.SHIPPED },
      include: {
        buyer: true,
        items: true,
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map(this.toBrief);
  }

  async claimOrder(id) {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          buyer: true,
          items: true,
        },
      });

      if (!order) {
        throw new ResourceNotFoundError(`Order not found: ${id}`);
      }

      if (order.status !== OrderStatus.SHIPPED) {
        throw new BadRequestError(
          `Order is not available for claiming (status: ${order.status})`,
          'INVALID_STATUS'
        );
      }

      return await tx.order.update({
        where: { id },
        data: { status: OrderStatus.OUT_FOR_DELIVERY },
        include: {
          buyer: true,
          items: true,
        },
      });
    });

    return this.toBrief(updated);
  }

  async deliverOrder(id) {
    const updated = await prisma.$transaction(async (tx) => {
      const order = await tx.order.findUnique({
        where: { id },
        include: {
          buyer: true,
          items: true,
        },
      });

      if (!order) {
        throw new ResourceNotFoundError(`Order not found: ${id}`);
      }

      if (order.status !== OrderStatus.OUT_FOR_DELIVERY) {
        throw new BadRequestError(
          `Order is not out for delivery (status: ${order.status})`,
          'INVALID_STATUS'
        );
      }

      return await tx.order.update({
        where: { id },
        data: { status: OrderStatus.DELIVERED },
        include: {
          buyer: true,
          items: true,
        },
      });
    });

    return this.toBrief(updated);
  }

  toBrief(o) {
    return {
      id: Number(o.id),
      status: o.status,
      totalAmount: String(o.totalAmount),
      deliveryAddress: o.deliveryAddress || 'Standard Delivery Location',
      buyerName: o.buyer?.fullName || 'Buyer',
      buyerPhone: o.buyer?.phone || 'N/A',
      itemCount: o.items ? o.items.length : 0,
      createdAt: o.createdAt,
    };
  }
}

export const deliveryService = new DeliveryService();
