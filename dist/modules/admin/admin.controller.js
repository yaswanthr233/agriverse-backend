"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.adminController = exports.AdminController = void 0;
const admin_service_1 = require("./admin.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class AdminController {
    async dashboard(_req, res, next) {
        try {
            const stats = await admin_service_1.adminService.getDashboardStats();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(stats, 'Admin dashboard statistics retrieved'));
        }
        catch (error) {
            next(error);
        }
    }
    async listUsers(req, res, next) {
        try {
            const role = req.query.role;
            const search = req.query.search;
            const page = parseInt(req.query.page || '0', 10);
            const size = parseInt(req.query.size || '20', 10);
            const result = await admin_service_1.adminService.listUsers(role, search, page, size);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Users retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getUser(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const user = await admin_service_1.adminService.getUser(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(user, 'User details retrieved'));
        }
        catch (error) {
            next(error);
        }
    }
    async setUserActive(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const active = req.query.active === 'true';
            const user = await admin_service_1.adminService.setUserActive(id, active);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(user, active ? 'User account enabled' : 'User account disabled'));
        }
        catch (error) {
            next(error);
        }
    }
    async listSellers(_req, res, next) {
        try {
            const sellers = await admin_service_1.adminService.listSellers();
            return res.status(200).json(ApiResponse_1.ApiResponse.success(sellers, 'Sellers retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async listProducts(req, res, next) {
        try {
            const category = req.query.category;
            const active = req.query.active !== undefined ? req.query.active === 'true' : undefined;
            const search = req.query.search;
            const page = parseInt(req.query.page || '0', 10);
            const size = parseInt(req.query.size || '20', 10);
            const result = await admin_service_1.adminService.listProducts(category, active, search, page, size);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Products retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getProduct(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const product = await admin_service_1.adminService.getProduct(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(product, 'Product details retrieved'));
        }
        catch (error) {
            next(error);
        }
    }
    async setProductActive(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const active = req.query.active === 'true';
            const product = await admin_service_1.adminService.setProductActive(id, active);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(product, active ? 'Product enabled' : 'Product disabled'));
        }
        catch (error) {
            next(error);
        }
    }
    async listOrders(req, res, next) {
        try {
            const status = req.query.status;
            const search = req.query.search;
            const page = parseInt(req.query.page || '0', 10);
            const size = parseInt(req.query.size || '20', 10);
            const result = await admin_service_1.adminService.listOrders(status, search, page, size);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Orders retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getOrder(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const order = await admin_service_1.adminService.getOrder(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(order, 'Order details retrieved'));
        }
        catch (error) {
            next(error);
        }
    }
    async restoreUser(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const user = await admin_service_1.adminService.restoreUser(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(user, 'User account restored'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteUser(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            await admin_service_1.adminService.deleteUser(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'User account deleted'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.AdminController = AdminController;
exports.adminController = new AdminController();
