"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.deliveryController = exports.DeliveryController = void 0;
const delivery_service_1 = require("./delivery.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class DeliveryController {
    async getAvailableOrders(_req, res, next) {
        try {
            const orders = await delivery_service_1.deliveryService.getAvailableOrders();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(orders, 'Available delivery orders retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async claimOrder(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const order = await delivery_service_1.deliveryService.claimOrder(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(order, 'Order claimed — marked Out for Delivery'));
        }
        catch (error) {
            next(error);
        }
    }
    async deliverOrder(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const order = await delivery_service_1.deliveryService.deliverOrder(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(order, 'Order marked as Delivered'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.DeliveryController = DeliveryController;
exports.deliveryController = new DeliveryController();
