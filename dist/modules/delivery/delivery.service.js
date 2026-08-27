"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryService = exports.DeliveryService = void 0;
const database_1 = require("../../config/database");
const errors_1 = require("../../common/errors");
const constants_1 = require("../../common/constants");
class DeliveryService {
    async getAvailableOrders() {
        const orders = await database_1.prisma.order.findMany({
            where: { status: constants_1.OrderStatus.SHIPPED },
            include: {
                buyer: true,
                items: true,
            },
            orderBy: { createdAt: 'desc' },
        });
        return orders.map(this.toBrief);
    }
    async claimOrder(id) {
        const order = await database_1.prisma.order.findUnique({
            where: { id },
            include: {
                buyer: true,
                items: true,
            },
        });
        if (!order) {
            throw new errors_1.ResourceNotFoundError(`Order not found: ${id}`);
        }
        if (order.status !== constants_1.OrderStatus.SHIPPED) {
            throw new errors_1.BadRequestError(`Order is not available for claiming (status: ${order.status})`, 'INVALID_STATUS');
        }
        const updated = await database_1.prisma.order.update({
            where: { id },
            data: { status: constants_1.OrderStatus.OUT_FOR_DELIVERY },
            include: {
                buyer: true,
                items: true,
            },
        });
        return this.toBrief(updated);
    }
    async deliverOrder(id) {
        const order = await database_1.prisma.order.findUnique({
            where: { id },
            include: {
                buyer: true,
                items: true,
            },
        });
        if (!order) {
            throw new errors_1.ResourceNotFoundError(`Order not found: ${id}`);
        }
        if (order.status !== constants_1.OrderStatus.OUT_FOR_DELIVERY) {
            throw new errors_1.BadRequestError(`Order is not out for delivery (status: ${order.status})`, 'INVALID_STATUS');
        }
        const updated = await database_1.prisma.order.update({
            where: { id },
            data: { status: constants_1.OrderStatus.DELIVERED },
            include: {
                buyer: true,
                items: true,
            },
        });
        return this.toBrief(updated);
    }
    toBrief(o) {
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
exports.DeliveryService = DeliveryService;
exports.deliveryService = new DeliveryService();
