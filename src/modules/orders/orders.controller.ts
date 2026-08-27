import { Request, Response, NextFunction } from 'express';
import { orderService } from './orders.service';
import { ApiResponse } from '../../common/ApiResponse';
import { OrderStatus } from '../../common/constants';

export class OrderController {
  async placeOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const order = await orderService.placeOrder(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(order, 'Order placed successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMyOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await orderService.getMyOrders(req.user!.id);
      return res.status(200).json(ApiResponse.success(orders, 'Orders retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getSellerOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await orderService.getSellerOrders(req.user!.id);
      return res.status(200).json(ApiResponse.success(orders, 'Incoming seller orders retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getDeliveryOrders(_req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await orderService.getDeliveryOrders();
      return res.status(200).json(ApiResponse.success(orders, 'Delivery pipeline orders retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getDeliveryEarnings(_req: Request, res: Response, next: NextFunction) {
    try {
      const earnings = await orderService.getDeliveryEarnings();
      return res.status(200).json(ApiResponse.success(earnings, 'Delivery earnings retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getOrderById(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = BigInt(req.params.id);
      const order = await orderService.getOrderById(
        req.user!.id,
        req.user!.email,
        req.user!.role,
        orderId
      );
      return res.status(200).json(ApiResponse.success(order, 'Order details retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateStatus(req: Request, res: Response, next: NextFunction) {
    try {
      const orderId = BigInt(req.params.id);
      const newStatus = req.query.status as OrderStatus;
      const order = await orderService.updateStatus(
        req.user!.id,
        req.user!.email,
        req.user!.role,
        orderId,
        newStatus
      );
      return res.status(200).json(ApiResponse.success(order, 'Order status updated successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const orderController = new OrderController();
