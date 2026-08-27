"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.livestockController = exports.LivestockController = void 0;
const livestock_service_1 = require("./livestock.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class LivestockController {
    async getMyLivestock(req, res, next) {
        try {
            const list = await livestock_service_1.livestockService.getMyLivestock(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(list, 'Livestock retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getMarketplace(req, res, next) {
        try {
            const page = parseInt(req.query.page || '0', 10);
            const size = parseInt(req.query.size || '10', 10);
            const pageResult = await livestock_service_1.livestockService.getMarketplace(page, size);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(pageResult, 'Marketplace livestock retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getById(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const item = await livestock_service_1.livestockService.getById(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(item, 'Livestock details retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async addLivestock(req, res, next) {
        try {
            const item = await livestock_service_1.livestockService.addLivestock(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(item, 'Livestock added successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateLivestock(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const item = await livestock_service_1.livestockService.updateLivestock(req.user.id, id, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(item, 'Livestock updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteLivestock(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            await livestock_service_1.livestockService.deleteLivestock(req.user.id, id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Livestock deleted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.LivestockController = LivestockController;
exports.livestockController = new LivestockController();
