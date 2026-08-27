"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.marketPriceController = exports.MarketPriceController = void 0;
const market_service_1 = require("./market.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class MarketPriceController {
    async getPrices(_req, res, next) {
        try {
            const prices = await market_service_1.marketPriceService.getLatestPrices();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(prices, 'Market prices retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.MarketPriceController = MarketPriceController;
exports.marketPriceController = new MarketPriceController();
