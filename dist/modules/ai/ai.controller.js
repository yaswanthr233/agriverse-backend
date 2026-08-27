"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.aiController = exports.AiController = void 0;
const ai_service_1 = require("./ai.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class AiController {
    async chat(req, res, next) {
        try {
            const result = await ai_service_1.aiService.chat(req.body.message);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'AI response generated'));
        }
        catch (error) {
            next(error);
        }
    }
    async scan(req, res, next) {
        try {
            const type = (req.body.type || req.query.type) || 'crop';
            const file = req.file;
            const result = await ai_service_1.aiService.scan(type, file);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Disease scan completed'));
        }
        catch (error) {
            next(error);
        }
    }
    async recommendCrops(req, res, next) {
        try {
            const result = await ai_service_1.aiService.recommendCrops(req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Crop recommendations generated'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AiController = AiController;
exports.aiController = new AiController();
