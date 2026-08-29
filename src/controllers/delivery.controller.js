import { deliveryService } from '../services/delivery.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class DeliveryController {
  async getAvailableOrders(_req, res, next) {
    try {
      const orders = await deliveryService.getAvailableOrders();
      res.status(200).json(ApiResponse.success(orders));
    } catch (err) {
      next(err);
    }
  }

  async claimOrder(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const claimed = await deliveryService.claimOrder(id, req.user);
      res.status(200).json(ApiResponse.success(claimed, 'Order claimed for delivery'));
    } catch (err) {
      next(err);
    }
  }

  async deliverOrder(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const delivered = await deliveryService.deliverOrder(id, req.user);
      res.status(200).json(ApiResponse.success(delivered, 'Order marked as delivered'));
    } catch (err) {
      next(err);
    }
  }
}

export const deliveryController = new DeliveryController();
