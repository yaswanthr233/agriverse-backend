import { productService } from '../services/products.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class ProductController {
  async getCatalog(req, res, next) {
    try {
      const { category, search, page, size } = req.query;
      const p = page !== undefined ? parseInt(page, 10) : 0;
      const s = size !== undefined ? parseInt(size, 10) : 12;

      const result = await productService.getCatalog(category, search, p, s);
      res.status(200).json(
        ApiResponse.paginated(result.content, result.totalElements, result.number, result.size)
      );
    } catch (err) {
      next(err);
    }
  }

  async getById(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const product = await productService.getById(id);
      res.status(200).json(ApiResponse.success(product));
    } catch (err) {
      next(err);
    }
  }

  async getMyProducts(req, res, next) {
    try {
      const items = await productService.getMyProducts(req.user.id);
      res.status(200).json(ApiResponse.success(items));
    } catch (err) {
      next(err);
    }
  }

  async createProduct(req, res, next) {
    try {
      const product = await productService.createProduct(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(product, 'Product created successfully'));
    } catch (err) {
      next(err);
    }
  }

  async updateProduct(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const product = await productService.updateProduct(req.user.id, id, req.body);
      res.status(200).json(ApiResponse.success(product, 'Product updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteProduct(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await productService.deleteProduct(req.user.id, id);
      res.status(200).json(ApiResponse.success(null, 'Product deleted successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const productController = new ProductController();
