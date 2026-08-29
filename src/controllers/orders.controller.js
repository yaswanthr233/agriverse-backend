import { orderService } from '../services/orders.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class OrderController {
  async placeOrder(req, res, next) {
    try {
      const order = await orderService.placeOrder(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(order, 'Order placed successfully'));
    } catch (err) {
      next(err);
    }
  }

  async getMyOrders(req, res, next) {
    try {
      const orders = await orderService.getMyOrders(req.user.id);
      res.status(200).json(ApiResponse.success(orders));
    } catch (err) {
      next(err);
    }
  }

  async getSellerOrders(req, res, next) {
    try {
      const orders = await orderService.getSellerOrders(req.user.id);
      res.status(200).json(ApiResponse.success(orders));
    } catch (err) {
      next(err);
    }
  }

  async getDeliveryOrders(_req, res, next) {
    try {
      const orders = await orderService.getDeliveryOrders();
      res.status(200).json(ApiResponse.success(orders));
    } catch (err) {
      next(err);
    }
  }

  async getDeliveryEarnings(_req, res, next) {
    try {
      const earnings = await orderService.getDeliveryEarnings();
      res.status(200).json(ApiResponse.success(earnings));
    } catch (err) {
      next(err);
    }
  }

  async getOrderById(req, res, next) {
    try {
      const orderId = BigInt(req.params.id);
      const order = await orderService.getOrderById(
        req.user.id,
        req.user.email,
        req.user.role,
        orderId
      );
      res.status(200).json(ApiResponse.success(order));
    } catch (err) {
      next(err);
    }
  }

  async updateStatus(req, res, next) {
    try {
      const orderId = BigInt(req.params.id);
      const status = req.body?.status || req.query?.status;

      console.log(
        `[OrderStatus] Order ID: ${orderId} | User: ${req.user.id} (${req.user.role}) | Requested Status: ${status}`
      );

      const updated = await orderService.updateStatus(
        req.user.id,
        req.user.email,
        req.user.role,
        orderId,
        status
      );

      console.log(
        `[OrderStatus] Order ID: ${orderId} successfully transitioned to ${updated.status}`
      );

      res.status(200).json(ApiResponse.success(updated, 'Order status updated successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const orderController = new OrderController();
