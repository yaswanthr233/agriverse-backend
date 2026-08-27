import { Request, Response, NextFunction } from 'express';
import { marketPriceService } from './market.service';
import { ApiResponse } from '../../common/ApiResponse';

export class MarketPriceController {
  async getPrices(_req: Request, res: Response, next: NextFunction) {
    try {
      const prices = await marketPriceService.getLatestPrices();
      return res.status(200).json(ApiResponse.success(prices, 'Market prices retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const marketPriceController = new MarketPriceController();
