import { prisma } from '../config/database.js';
import { BadRequestError, ResourceNotFoundError } from '../utils/errors.js';
import { OrderStatus } from '../utils/constants.js';
import { sendOrderStatusUpdatedEmailToBuyer } from './email.service.js';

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

  async claimOrder(id, partner) {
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
          items: { include: { product: { include: { seller: true } } } },
        },
      });
    });

    // Notify buyer that order is Out For Delivery with Delivery Partner's real name
    try {
      if (updated.buyer?.email) {
        const partnerName = partner?.fullName || 'Our Delivery Partner';
        void sendOrderStatusUpdatedEmailToBuyer({
          buyerEmail: updated.buyer.email,
          buyerName: updated.buyer.fullName,
          orderId: Number(updated.id),
          oldStatus: OrderStatus.SHIPPED,
          newStatus: OrderStatus.OUT_FOR_DELIVERY,
          sellerName: updated.items?.[0]?.product?.seller?.fullName || null,
          deliveryPartnerName: partnerName,
          items: updated.items.map((i) => ({
            name: i.product?.name,
            quantity: i.quantity,
            unitPrice: Number(i.unitPrice),
            subtotal: Number(i.subtotal),
          })),
          totalAmount: Number(updated.totalAmount),
          deliveryAddress: updated.deliveryAddress,
        });
      }
    } catch (e) {
      console.warn('[delivery] Email dispatch failure on claim:', e.message);
    }

    return this.toBrief(updated);
  }

  async deliverOrder(id, partner) {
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
          items: { include: { product: { include: { seller: true } } } },
        },
      });
    });

    // Notify buyer that order is Delivered with Delivery Partner's real name
    try {
      if (updated.buyer?.email) {
        const partnerName = partner?.fullName || 'Our Delivery Partner';
        void sendOrderStatusUpdatedEmailToBuyer({
          buyerEmail: updated.buyer.email,
          buyerName: updated.buyer.fullName,
          orderId: Number(updated.id),
          oldStatus: OrderStatus.OUT_FOR_DELIVERY,
          newStatus: OrderStatus.DELIVERED,
          sellerName: updated.items?.[0]?.product?.seller?.fullName || null,
          deliveryPartnerName: partnerName,
          items: updated.items.map((i) => ({
            name: i.product?.name,
            quantity: i.quantity,
            unitPrice: Number(i.unitPrice),
            subtotal: Number(i.subtotal),
          })),
          totalAmount: Number(updated.totalAmount),
          deliveryAddress: updated.deliveryAddress,
        });
      }
    } catch (e) {
      console.warn('[delivery] Email dispatch failure on delivery:', e.message);
    }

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
