import { prisma } from '../../config/database';
import { BadRequestError, ResourceNotFoundError } from '../../common/errors';
import { OrderStatus } from '../../common/constants';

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

  async claimOrder(id: bigint) {
    const order = await prisma.order.findUnique({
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

    const updated = await prisma.order.update({
      where: { id },
      data: { status: OrderStatus.OUT_FOR_DELIVERY },
      include: {
        buyer: true,
        items: true,
      },
    });

    return this.toBrief(updated);
  }

  async deliverOrder(id: bigint) {
    const order = await prisma.order.findUnique({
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

    const updated = await prisma.order.update({
      where: { id },
      data: { status: OrderStatus.DELIVERED },
      include: {
        buyer: true,
        items: true,
      },
    });

    return this.toBrief(updated);
  }

  private toBrief(o: any) {
    return {
      id: o.id,
      status: o.status,
      totalAmount: String(o.totalAmount),
      deliveryAddress: o.deliveryAddress,
      buyerName: o.buyer?.fullName || null,
      buyerPhone: o.buyer?.phone || null,
      itemCount: o.items ? o.items.length : 0,
      createdAt: o.createdAt,
    };
  }
}

export const deliveryService = new DeliveryService();
