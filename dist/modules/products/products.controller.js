"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.productController = exports.ProductController = void 0;
const products_service_1 = require("./products.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class ProductController {
    async getCatalog(req, res, next) {
        try {
            const category = req.query.category;
            const search = req.query.search;
            const page = parseInt(req.query.page || '0', 10);
            const size = parseInt(req.query.size || '12', 10);
            const result = await products_service_1.productService.getCatalog(category, search, page, size);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(result, 'Products retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getById(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const item = await products_service_1.productService.getById(id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(item, 'Product details retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async getMyProducts(req, res, next) {
        try {
            const list = await products_service_1.productService.getMyProducts(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(list, 'Seller products retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async createProduct(req, res, next) {
        try {
            const item = await products_service_1.productService.createProduct(req.user.id, req.body);
            return res.status(201).json(ApiResponse_1.ApiResponse.success(item, 'Product created successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async updateProduct(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            const item = await products_service_1.productService.updateProduct(req.user.id, id, req.body);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(item, 'Product updated successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async deleteProduct(req, res, next) {
        try {
            const id = BigInt(req.params.id);
            await products_service_1.productService.deleteProduct(req.user.id, id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(null, 'Product deleted successfully'));
        }
        catch (error) {
            next(error);
        }
    }
}
exports.ProductController = ProductController;
exports.productController = new ProductController();
