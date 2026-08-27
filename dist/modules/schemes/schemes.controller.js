"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.schemeController = exports.SchemeController = void 0;
const schemes_service_1 = require("./schemes.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class SchemeController {
    async getSchemesForUser(req, res, next) {
        try {
            const schemes = await schemes_service_1.schemeService.getSchemesForUser(req.user?.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(schemes, 'Government schemes retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async apply(req, res, next) {
        try {
            const schemeId = BigInt(req.params.id);
            const app = await schemes_service_1.schemeService.apply(req.user.id, schemeId);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(app, 'Application submitted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    // Admin controllers
    async listAllSchemes(_req, res, next) {
        try {
            const schemes = await schemes_service_1.schemeService.listAllSchemes();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(schemes, 'Schemes retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async createScheme(req, res, next) {
        try {
            const scheme = await schemes_service_1.schemeService.createScheme(req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(scheme, 'Scheme created successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateScheme(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const scheme = await schemes_service_1.schemeService.updateScheme(id, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(scheme, 'Scheme updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteScheme(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            await schemes_service_1.schemeService.deleteScheme(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Scheme deleted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async toggleHighlight(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const highlight = req.query.highlight === 'true';
            const scheme = await schemes_service_1.schemeService.toggleHighlight(id, highlight);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(scheme, highlight ? 'Scheme highlighted' : 'Scheme unhighlighted'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.SchemeController = SchemeController;
exports.schemeController = new SchemeController();
