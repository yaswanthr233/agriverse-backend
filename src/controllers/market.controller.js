import { marketPriceService } from '../services/market.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class MarketController {
  async getLatestPrices(_req, res, next) {
    try {
      const prices = await marketPriceService.getLatestPrices();
      res.status(200).json(ApiResponse.success(prices));
    } catch (err) {
      next(err);
    }
  }
}

export const marketController = new MarketController();
