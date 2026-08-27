"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.farmerAnalyticsController = exports.FarmerAnalyticsController = void 0;
const analytics_service_1 = require("./analytics.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class FarmerAnalyticsController {
    async getAnalytics(req, res, next) {
        try {
            const analytics = await analytics_service_1.farmerAnalyticsService.getAnalytics(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(analytics, 'Farmer analytics retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.FarmerAnalyticsController = FarmerAnalyticsController;
exports.farmerAnalyticsController = new FarmerAnalyticsController();
