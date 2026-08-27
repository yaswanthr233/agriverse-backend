import { Request, Response, NextFunction } from 'express';
import { paymentService } from './payments.service';
import { ApiResponse } from '../../common/ApiResponse';

export class PaymentController {
  getConfig(_req: Request, res: Response) {
    const config = paymentService.getConfig();
    return res.status(200).json(ApiResponse.success(config, 'Payment config retrieved'));
  }

  async createRazorpayOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await paymentService.createRazorpayOrder(req.body.items || []);
      return res.status(200).json(ApiResponse.success(result, 'Razorpay order created'));
    } catch (error) {
      next(error);
    }
  }
}

export const paymentController = new PaymentController();
