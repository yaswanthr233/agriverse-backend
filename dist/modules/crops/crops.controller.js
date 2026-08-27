"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.cropController = exports.CropController = void 0;
const crops_service_1 = require("./crops.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class CropController {
    async getMyCrops(req, res, next) {
        try {
            const crops = await crops_service_1.cropService.getMyCrops(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(crops, 'Crops retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async addCrop(req, res, next) {
        try {
            const crop = await crops_service_1.cropService.addCrop(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(crop, 'Crop added successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateCrop(req, res, next) {
        try {
            const cropId = BigInt(req.params.id);
            const crop = await crops_service_1.cropService.updateCrop(req.user.id, cropId, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(crop, 'Crop updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteCrop(req, res, next) {
        try {
            const cropId = BigInt(req.params.id);
            await crops_service_1.cropService.deleteCrop(req.user.id, cropId);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Crop deleted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.CropController = CropController;
exports.cropController = new CropController();
