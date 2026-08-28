import { paymentService } from '../services/payments.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class PaymentController {
  getConfig(_req, res, next) {
    try {
      const config = paymentService.getConfig();
      res.status(200).json(ApiResponse.success(config));
    } catch (err) {
      next(err);
    }
  }

  async createRazorpayOrder(req, res, next) {
    try {
      const result = await paymentService.createRazorpayOrder(req.body.items);
      res.status(200).json(ApiResponse.success(result));
    } catch (err) {
      next(err);
    }
  }
}

export const paymentController = new PaymentController();
