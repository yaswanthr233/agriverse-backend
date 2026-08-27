import { Request, Response, NextFunction } from 'express';
import { farmerAnalyticsService } from './analytics.service';
import { ApiResponse } from '../../common/ApiResponse';

export class FarmerAnalyticsController {
  async getAnalytics(req: Request, res: Response, next: NextFunction) {
    try {
      const analytics = await farmerAnalyticsService.getAnalytics(req.user!.id);
      return res.status(200).json(ApiResponse.success(analytics, 'Farmer analytics retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const farmerAnalyticsController = new FarmerAnalyticsController();
