"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.farmController = exports.FarmController = void 0;
const farms_service_1 = require("./farms.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class FarmController {
    async getMyFarm(req, res, next) {
        try {
            const farm = await farms_service_1.farmService.getMyFarm(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(farm, 'Farm details retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async saveFarm(req, res, next) {
        try {
            const farm = await farms_service_1.farmService.saveOrUpdateFarm(req.user.id, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(farm, 'Farm profile updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.FarmController = FarmController;
exports.farmController = new FarmController();
