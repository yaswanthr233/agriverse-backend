"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.orderController = exports.OrderController = void 0;
const orders_service_1 = require("./orders.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class OrderController {
    async placeOrder(req, res, next) {
        try {
            const order = await orders_service_1.orderService.placeOrder(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(order, 'Order placed successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getMyOrders(req, res, next) {
        try {
            const orders = await orders_service_1.orderService.getMyOrders(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(orders, 'Orders retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getSellerOrders(req, res, next) {
        try {
            const orders = await orders_service_1.orderService.getSellerOrders(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(orders, 'Incoming seller orders retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getDeliveryOrders(_req, res, next) {
        try {
            const orders = await orders_service_1.orderService.getDeliveryOrders();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(orders, 'Delivery pipeline orders retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getDeliveryEarnings(_req, res, next) {
        try {
            const earnings = await orders_service_1.orderService.getDeliveryEarnings();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(earnings, 'Delivery earnings retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getOrderById(req, res, next) {
        try {
            const orderId = BigInt(req.params.id);
            const order = await orders_service_1.orderService.getOrderById(req.user.id, req.user.email, req.user.role, orderId);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(order, 'Order details retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateStatus(req, res, next) {
        try {
            const orderId = BigInt(req.params.id);
            const newStatus = req.query.status;
            const order = await orders_service_1.orderService.updateStatus(req.user.id, req.user.email, req.user.role, orderId, newStatus);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(order, 'Order status updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.OrderController = OrderController;
exports.orderController = new OrderController();
