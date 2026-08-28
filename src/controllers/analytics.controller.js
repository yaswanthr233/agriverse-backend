import { farmerAnalyticsService } from '../services/analytics.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class AnalyticsController {
  async getFarmerAnalytics(req, res, next) {
    try {
      const analytics = await farmerAnalyticsService.getAnalytics(req.user.id);
      res.status(200).json(ApiResponse.success(analytics));
    } catch (err) {
      next(err);
    }
  }
}

export const analyticsController = new AnalyticsController();
