"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderService = exports.OrderService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
const orders_transition_1 = require("./orders.transition");
class OrderService {
    async placeOrder(buyerId, data) {
        const buyer = await database_1.prisma.user.findUnique({ where: { id: buyerId } });
        if (!buyer)
            throw new errors_1.ResourceNotFoundError('User not found');
        const productIds = data.items.map((i) => BigInt(i.productId));
        const products = await database_1.prisma.product.findMany({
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
                throw new errors_1.ResourceNotFoundError(`Product with ID ${item.productId} not found`);
            }
            const available = p.stock ?? 0;
            if (available < item.quantity) {
                throw new errors_1.BadRequestError(`Insufficient stock for product '${p.name}'. Requested: ${item.quantity}, Available: ${available}`);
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
        const tax = Math.round(subtotal * constants_1.PRICING.TAX_RATE * 100) / 100;
        const shipping = subtotal >= constants_1.PRICING.FREE_SHIPPING_THRESHOLD ? 0 : constants_1.PRICING.SHIPPING_FEE;
        const totalAmount = subtotal + tax + shipping;
        const paymentMethod = (data.paymentMethod || 'COD').toUpperCase();
        let paymentRef = data.paymentRef || null;
        if (paymentMethod === 'RAZORPAY') {
            paymentRef = data.razorpayPaymentId || data.paymentRef || 'RAZORPAY_PAID';
        }
        // Execute atomic order placement & stock deduction
        const createdOrder = await database_1.prisma.$transaction(async (tx) => {
            const order = await tx.order.create({
                data: {
                    buyerId,
                    deliveryAddress: data.deliveryAddress.trim(),
                    paymentRef,
                    status: constants_1.OrderStatus.PENDING,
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
        return this.mapOrder(createdOrder);
    }
    async getMyOrders(buyerId) {
        const orders = await database_1.prisma.order.findMany({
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
        const orders = await database_1.prisma.order.findMany({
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
        const orders = await database_1.prisma.order.findMany({
            where: {
                status: {
                    in: [
                        constants_1.OrderStatus.SHIPPED,
                        constants_1.OrderStatus.OUT_FOR_DELIVERY,
                        constants_1.OrderStatus.DELIVERED,
                        constants_1.OrderStatus.RETURNED,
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
        const delivered = await database_1.prisma.order.findMany({
            where: { status: constants_1.OrderStatus.DELIVERED },
            include: { buyer: true },
            orderBy: { createdAt: 'desc' },
        });
        const now = new Date();
        // Monday of current week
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
            const fee = Math.max(constants_1.PRICING.MIN_DELIVERY_FEE, Math.round(amount * constants_1.PRICING.DELIVERY_FEE_RATE * 100) / 100);
            totalEarnings += fee;
            const completedAt = o.updatedAt || o.createdAt;
            if (completedAt >= monday) {
                thisWeekEarnings += fee;
                thisWeekDeliveries++;
            }
            const dayName = dayNames[completedAt.getDay()];
            if (dayName && daysMap[dayName] !== undefined) {
                daysMap[dayName] += fee;
            }
        }
        const weeklyBreakdown = Object.entries(daysMap).map(([day, earnings]) => ({
            day,
            earnings,
        }));
        const recentTransactions = delivered.slice(0, 10).map((o) => {
            const amount = Number(o.totalAmount);
            const fee = Math.max(constants_1.PRICING.MIN_DELIVERY_FEE, Math.round(amount * constants_1.PRICING.DELIVERY_FEE_RATE * 100) / 100);
            return {
                orderId: o.id,
                customer: o.buyer.fullName,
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
        const order = await database_1.prisma.order.findUnique({
            where: { id: orderId },
            include: {
                buyer: true,
                items: { include: { product: { include: { seller: true } } } },
            },
        });
        if (!order) {
            throw new errors_1.ResourceNotFoundError('Order not found');
        }
        const isBuyer = order.buyerId === userId || order.buyer.email === userEmail;
        const isSeller = order.items.some((i) => i.product.sellerId === userId || i.product.seller.email === userEmail);
        const isAdmin = role === 'ADMIN';
        const isDeliveryPartner = role === 'DELIVERY_PARTNER';
        const isDeliveryStage = order.status === constants_1.OrderStatus.SHIPPED ||
            order.status === constants_1.OrderStatus.OUT_FOR_DELIVERY ||
            order.status === constants_1.OrderStatus.DELIVERED ||
            order.status === constants_1.OrderStatus.RETURNED;
        if (!isBuyer && !isSeller && !isAdmin && !(isDeliveryPartner && isDeliveryStage)) {
            throw new errors_1.ForbiddenError('You do not have access to this order');
        }
        if (isSeller && !isBuyer && !isAdmin) {
            return this.mapScopedOrder(order, userId);
        }
        return this.mapOrder(order);
    }
    async updateStatus(userId, userEmail, role, orderId, newStatus) {
        const order = await database_1.prisma.order.findUnique({
            where: { id: orderId },
            include: {
                buyer: true,
                items: { include: { product: true } },
            },
        });
        if (!order) {
            throw new errors_1.ResourceNotFoundError('Order not found');
        }
        const currentStatus = order.status;
        const isBuyer = order.buyerId === userId || order.buyer.email === userEmail;
        const isSeller = order.items.some((i) => i.product.sellerId === userId);
        const isDeliveryPartner = role === 'DELIVERY_PARTNER';
        const isDeliveryStage = currentStatus === constants_1.OrderStatus.SHIPPED ||
            currentStatus === constants_1.OrderStatus.OUT_FOR_DELIVERY ||
            currentStatus === constants_1.OrderStatus.DELIVERED;
        if (role !== 'ADMIN' && !isBuyer && !isSeller && !(isDeliveryPartner && isDeliveryStage)) {
            throw new errors_1.ForbiddenError('You do not have access to this order');
        }
        // Role-specific transition validation
        orders_transition_1.orderStatusTransitionService.validateTransition(currentStatus, newStatus);
        orders_transition_1.orderStatusTransitionService.validateRoleForTransition(currentStatus, newStatus, role, isBuyer);
        // If order is CANCELLED or RETURNED, restore inventory
        const shouldRestoreStock = newStatus === constants_1.OrderStatus.CANCELLED || newStatus === constants_1.OrderStatus.RETURNED;
        const updated = await database_1.prisma.$transaction(async (tx) => {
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
        return this.mapOrder(updated);
    }
    mapOrder(o) {
        return {
            id: o.id,
            status: o.status,
            totalAmount: Number(o.totalAmount),
            deliveryAddress: o.deliveryAddress,
            paymentRef: o.paymentRef,
            buyerName: o.buyer?.fullName || null,
            buyerEmail: o.buyer?.email || null,
            items: (o.items || []).map((i) => ({
                productId: i.product?.id || i.productId,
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
        const scopedItems = (o.items || []).filter((i) => i.product?.sellerId === sellerId);
        const sellerTotal = scopedItems.reduce((sum, i) => sum + Number(i.subtotal), 0);
        return {
            id: o.id,
            status: o.status,
            totalAmount: sellerTotal,
            deliveryAddress: o.deliveryAddress,
            paymentRef: o.paymentRef,
            buyerName: o.buyer?.fullName || null,
            buyerEmail: o.buyer?.email || null,
            items: scopedItems.map((i) => ({
                productId: i.product?.id || i.productId,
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
exports.OrderService = OrderService;
exports.orderService = new OrderService();
