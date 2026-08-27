import { Request, Response, NextFunction } from 'express';
import { deliveryService } from './delivery.service';
import { ApiResponse } from '../../common/ApiResponse';

export class DeliveryController {
  async getAvailableOrders(_req: Request, res: Response, next: NextFunction) {
    try {
      const orders = await deliveryService.getAvailableOrders();
      return res.status(200).json(ApiResponse.success(orders, 'Available delivery orders retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async claimOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const order = await deliveryService.claimOrder(id);
      return res.status(200).json(ApiResponse.success(order, 'Order claimed — marked Out for Delivery'));
    } catch (error) {
      next(error);
    }
  }

  async deliverOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const order = await deliveryService.deliverOrder(id);
      return res.status(200).json(ApiResponse.success(order, 'Order marked as Delivered'));
    } catch (error) {
      next(error);
    }
  }
}

export const deliveryController = new DeliveryController();
