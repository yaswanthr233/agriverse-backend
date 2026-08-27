"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.vetController = exports.VetController = void 0;
const vets_service_1 = require("./vets.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class VetController {
    async listVets(_req, res, next) {
        try {
            const vets = await vets_service_1.vetService.listVets();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(vets, 'Veterinarians retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.VetController = VetController;
exports.vetController = new VetController();
