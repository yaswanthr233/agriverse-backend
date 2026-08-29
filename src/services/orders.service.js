import { prisma } from '../config/database.js';
import { BadRequestError, ForbiddenError, ResourceNotFoundError } from '../utils/errors.js';
import { OrderStatus, PRICING } from '../utils/constants.js';
import { orderStatusTransitionService } from './orders.transition.js';
import {
  sendOrderCreatedEmailToSeller,
  sendOrderStatusUpdatedEmailToBuyer,
  sendOrderCancelledByBuyerEmailToSeller,
} from './email.service.js';

export class OrderService {
  async placeOrder(buyerId, data) {
    const buyer = await prisma.user.findUnique({ where: { id: buyerId } });
    if (!buyer) throw new ResourceNotFoundError('User not found');

    const productIds = data.items.map((i) => BigInt(i.productId));
    const products = await prisma.product.findMany({
      where: { id: { in: productIds } },
      include: { seller: true },
    });

    const productMap = new Map();
    for (const p of products) {
      productMap.set(String(p.id), p);
    }

    // Validate product existence and inventory
    for (const item of data.items) {
      const p = productMap.get(String(item.productId));
      if (!p) {
        throw new ResourceNotFoundError(`Product with ID ${item.productId} not found`);
      }
      const available = p.stock ?? 0;
      if (available < item.quantity) {
        throw new BadRequestError(
          `Insufficient stock for product '${p.name}'. Requested: ${item.quantity}, Available: ${available}`
        );
      }
    }

    // Compute checkout pricing
    let subtotal = 0;
    const validatedItems = [];

    for (const item of data.items) {
      const p = productMap.get(String(item.productId));
      const unitPrice = Number(p.price);
      const lineSubtotal = unitPrice * item.quantity;
      subtotal += lineSubtotal;

      validatedItems.push({
        productId: p.id,
        quantity: item.quantity,
        unitPrice,
        subtotal: lineSubtotal,
      });
    }

    const tax = Math.round(subtotal * PRICING.TAX_RATE * 100) / 100;
    const shipping = subtotal >= PRICING.FREE_SHIPPING_THRESHOLD ? 0 : PRICING.SHIPPING_FEE;
    const totalAmount = subtotal + tax + shipping;

    const paymentMethod = (data.paymentMethod || 'COD').toUpperCase();
    let paymentRef = data.paymentRef || null;
    if (paymentMethod === 'RAZORPAY') {
      paymentRef = data.razorpayPaymentId || data.paymentRef || 'RAZORPAY_PAID';
    }

    // Execute atomic order placement & stock deduction
    const createdOrder = await prisma.$transaction(async (tx) => {
      const order = await tx.order.create({
        data: {
          buyerId,
          deliveryAddress: data.deliveryAddress.trim(),
          paymentRef,
          status: OrderStatus.PENDING,
          totalAmount,
          items: {
            create: validatedItems.map((vi) => ({
              productId: vi.productId,
              quantity: vi.quantity,
              unitPrice: vi.unitPrice,
              subtotal: vi.subtotal,
            })),
          },
        },
        include: {
          buyer: true,
          items: { include: { product: { include: { seller: true } } } },
        },
      });

      for (const vi of validatedItems) {
        await tx.product.update({
          where: { id: vi.productId },
          data: { stock: { decrement: vi.quantity } },
        });
      }

      return order;
    });

    // Notify each distinct seller asynchronously with personalized email
    try {
      const sellerMap = new Map();
      for (const item of createdOrder.items) {
        const seller = item.product?.seller;
        if (!seller || !seller.email) continue;
        const sId = String(seller.id);
        if (!sellerMap.has(sId)) {
          sellerMap.set(sId, { seller, items: [] });
        }
        sellerMap.get(sId).items.push({
          name: item.product.name,
          quantity: item.quantity,
          unitPrice: Number(item.unitPrice),
          subtotal: Number(item.subtotal),
        });
      }

      for (const [, { seller, items }] of sellerMap) {
        void sendOrderCreatedEmailToSeller({
          sellerEmail: seller.email,
          sellerName: seller.fullName,
          buyerName: buyer.fullName,
          buyerEmail: buyer.email,
          deliveryAddress: createdOrder.deliveryAddress,
          orderId: Number(createdOrder.id),
          items,
          totalAmount: Number(createdOrder.totalAmount),
          createdAt: createdOrder.createdAt,
        });
      }
    } catch (e) {
      console.warn('[orders] Email dispatch failure on order creation:', e.message);
    }

    return this.mapOrder(createdOrder);
  }

  async getMyOrders(buyerId) {
    const orders = await prisma.order.findMany({
      where: { buyerId },
      include: {
        buyer: true,
        items: { include: { product: { include: { seller: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((o) => this.mapOrder(o));
  }

  async getSellerOrders(sellerId) {
    const orders = await prisma.order.findMany({
      where: {
        items: {
          some: { product: { sellerId } },
        },
      },
      include: {
        buyer: true,
        items: { include: { product: { include: { seller: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });

    return orders.map((o) => this.mapScopedOrder(o, sellerId));
  }

  async getDeliveryOrders() {
    const orders = await prisma.order.findMany({
      where: {
        status: {
          in: [
            OrderStatus.SHIPPED,
            OrderStatus.OUT_FOR_DELIVERY,
            OrderStatus.DELIVERED,
            OrderStatus.RETURNED,
          ],
        },
      },
      include: {
        buyer: true,
        items: { include: { product: { include: { seller: true } } } },
      },
      orderBy: { createdAt: 'desc' },
    });
    return orders.map((o) => this.mapOrder(o));
  }

  async getDeliveryEarnings() {
    const delivered = await prisma.order.findMany({
      where: { status: OrderStatus.DELIVERED },
      include: { buyer: true },
      orderBy: { createdAt: 'desc' },
    });

    const now = new Date();
    const currentDay = now.getDay();
    const diffToMonday = currentDay === 0 ? -6 : 1 - currentDay;
    const monday = new Date(now);
    monday.setDate(now.getDate() + diffToMonday);
    monday.setHours(0, 0, 0, 0);

    let totalEarnings = 0;
    let thisWeekEarnings = 0;
    let thisWeekDeliveries = 0;

    const daysMap = {
      Mon: 0,
      Tue: 0,
      Wed: 0,
      Thu: 0,
      Fri: 0,
      Sat: 0,
      Sun: 0,
    };
    const dayNames = ['Sun', 'Mon', 'Tue', 'Wed', 'Thu', 'Fri', 'Sat'];

    for (const o of delivered) {
      const amount = Number(o.totalAmount);
      const fee = Math.max(
        PRICING.MIN_DELIVERY_FEE,
        Math.round(amount * PRICING.DELIVERY_FEE_RATE * 100) / 100
      );

      totalEarnings += fee;

      const orderDate = new Date(o.updatedAt || o.createdAt);
      if (orderDate >= monday) {
        thisWeekEarnings += fee;
        thisWeekDeliveries += 1;
        const dName = dayNames[orderDate.getDay()];
        if (daysMap[dName] !== undefined) {
          daysMap[dName] += fee;
        }
      }
    }

    const weeklyBreakdown = Object.entries(daysMap).map(([day, earnings]) => ({
      day,
      earnings,
    }));

    const recentTransactions = delivered.slice(0, 10).map((o) => {
      const amount = Number(o.totalAmount);
      const fee = Math.max(
        PRICING.MIN_DELIVERY_FEE,
        Math.round(amount * PRICING.DELIVERY_FEE_RATE * 100) / 100
      );
      return {
        orderId: Number(o.id),
        customer: o.buyer?.fullName || 'Customer',
        amount: fee,
        completedAt: o.updatedAt || o.createdAt,
      };
    });

    return {
      totalEarnings,
      thisWeekEarnings,
      totalDeliveries: delivered.length,
      thisWeekDeliveries,
      weeklyBreakdown,
      recentTransactions,
    };
  }

  async getOrderById(userId, userEmail, role, orderId) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: true,
        items: { include: { product: { include: { seller: true } } } },
      },
    });

    if (!order) {
      throw new ResourceNotFoundError('Order not found');
    }

    const isBuyer = String(order.buyerId) === String(userId) || order.buyer?.email === userEmail;
    const isSeller = order.items.some(
      (i) => String(i.product?.sellerId) === String(userId) || i.product?.seller?.email === userEmail
    );
    const isAdmin = role === 'ADMIN';
    const isDeliveryPartner = role === 'DELIVERY_PARTNER';
    const isDeliveryStage =
      order.status === OrderStatus.SHIPPED ||
      order.status === OrderStatus.OUT_FOR_DELIVERY ||
      order.status === OrderStatus.DELIVERED ||
      order.status === OrderStatus.RETURNED;

    if (!isBuyer && !isSeller && !isAdmin && !(isDeliveryPartner && isDeliveryStage)) {
      throw new ForbiddenError('You do not have access to this order');
    }

    if (isSeller && !isBuyer && !isAdmin) {
      return this.mapScopedOrder(order, userId);
    }

    return this.mapOrder(order);
  }

  async updateStatus(userId, userEmail, role, orderId, newStatus) {
    const order = await prisma.order.findUnique({
      where: { id: orderId },
      include: {
        buyer: true,
        items: { include: { product: { include: { seller: true } } } },
      },
    });

    if (!order) {
      throw new ResourceNotFoundError('Order not found');
    }

    const currentStatus = order.status;
    const isBuyer = String(order.buyerId) === String(userId) || order.buyer?.email === userEmail;
    const isSeller = order.items.some((i) => String(i.product?.sellerId) === String(userId));
    const isDeliveryPartner = role === 'DELIVERY_PARTNER';
    const isDeliveryStage =
      currentStatus === OrderStatus.SHIPPED ||
      currentStatus === OrderStatus.OUT_FOR_DELIVERY ||
      currentStatus === OrderStatus.DELIVERED;

    if (role !== 'ADMIN' && !isBuyer && !isSeller && !(isDeliveryPartner && isDeliveryStage)) {
      throw new ForbiddenError('You do not have access to this order');
    }

    // Role-specific transition validation
    orderStatusTransitionService.validateTransition(currentStatus, newStatus);
    orderStatusTransitionService.validateRoleForTransition(currentStatus, newStatus, role, isBuyer);

    // If order is CANCELLED or RETURNED, restore inventory
    const shouldRestoreStock =
      newStatus === OrderStatus.CANCELLED || newStatus === OrderStatus.RETURNED;

    const updated = await prisma.$transaction(async (tx) => {
      if (shouldRestoreStock) {
        for (const item of order.items) {
          await tx.product.update({
            where: { id: item.productId },
            data: { stock: { increment: item.quantity } },
          });
        }
      }

      return await tx.order.update({
        where: { id: orderId },
        data: { status: newStatus },
        include: {
          buyer: true,
          items: { include: { product: { include: { seller: true } } } },
        },
      });
    });

    // Send personalized transactional status update email only when status actually changes
    if (currentStatus !== newStatus) {
      try {
        if (newStatus === OrderStatus.CANCELLED && isBuyer) {
          // Farmer cancelled -> Notify distinct seller(s)
          const sellerMap = new Map();
          for (const item of updated.items) {
            const seller = item.product?.seller;
            if (!seller || !seller.email) continue;
            const sId = String(seller.id);
            if (!sellerMap.has(sId)) {
              sellerMap.set(sId, { seller, items: [] });
            }
            sellerMap.get(sId).items.push({
              name: item.product.name,
              quantity: item.quantity,
              unitPrice: Number(item.unitPrice),
              subtotal: Number(item.subtotal),
            });
          }

          for (const [, { seller, items }] of sellerMap) {
            void sendOrderCancelledByBuyerEmailToSeller({
              sellerEmail: seller.email,
              sellerName: seller.fullName,
              buyerName: updated.buyer?.fullName || 'Buyer',
              orderId: Number(updated.id),
              items,
              totalAmount: Number(updated.totalAmount),
            });
          }
        } else if (updated.buyer?.email) {
          // Seller / Partner updated status -> Notify Farmer
          const firstSeller = updated.items?.[0]?.product?.seller?.fullName || null;
          void sendOrderStatusUpdatedEmailToBuyer({
            buyerEmail: updated.buyer.email,
            buyerName: updated.buyer.fullName,
            orderId: Number(updated.id),
            oldStatus: currentStatus,
            newStatus,
            sellerName: firstSeller,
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
        console.warn('[orders] Email dispatch failure on status update:', e.message);
      }
    }

    if (isSeller && !isBuyer && role !== 'ADMIN') {
      return this.mapScopedOrder(updated, userId);
    }

    return this.mapOrder(updated);
  }

  mapOrder(o) {
    return {
      id: Number(o.id),
      status: o.status,
      totalAmount: Number(o.totalAmount),
      deliveryAddress: o.deliveryAddress,
      paymentRef: o.paymentRef,
      buyerName: o.buyer?.fullName || null,
      buyerEmail: o.buyer?.email || null,
      items: (o.items || []).map((i) => ({
        productId: Number(i.product?.id || i.productId),
        productName: i.product?.name || 'Product',
        productImageUrl: i.product?.imageUrl || null,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        subtotal: Number(i.subtotal),
      })),
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  }

  mapScopedOrder(o, sellerId) {
    const scopedItems = (o.items || []).filter(
      (i) => String(i.product?.sellerId) === String(sellerId)
    );
    const sellerTotal = scopedItems.reduce(
      (sum, i) => sum + Number(i.subtotal),
      0
    );

    return {
      id: Number(o.id),
      status: o.status,
      totalAmount: sellerTotal,
      deliveryAddress: o.deliveryAddress,
      paymentRef: o.paymentRef,
      buyerName: o.buyer?.fullName || null,
      buyerEmail: o.buyer?.email || null,
      items: scopedItems.map((i) => ({
        productId: Number(i.product?.id || i.productId),
        productName: i.product?.name || 'Product',
        productImageUrl: i.product?.imageUrl || null,
        quantity: i.quantity,
        unitPrice: Number(i.unitPrice),
        subtotal: Number(i.subtotal),
      })),
      createdAt: o.createdAt,
      updatedAt: o.updatedAt,
    };
  }
}

export const orderService = new OrderService();
