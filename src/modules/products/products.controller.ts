import { Request, Response, NextFunction } from 'express';
import { productService } from './products.service';
import { ApiResponse } from '../../common/ApiResponse';

export class ProductController {
  async getCatalog(req: Request, res: Response, next: NextFunction) {
    try {
      const category = req.query.category as string | undefined;
      const search = req.query.search as string | undefined;
      const page = parseInt((req.query.page as string) || '0', 10);
      const size = parseInt((req.query.size as string) || '12', 10);

      const result = await productService.getCatalog(category, search, page, size);
      return res.status(200).json(ApiResponse.success(result, 'Products retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const item = await productService.getById(id);
      return res.status(200).json(ApiResponse.success(item, 'Product details retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMyProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const list = await productService.getMyProducts(req.user!.id);
      return res.status(200).json(ApiResponse.success(list, 'Seller products retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async createProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await productService.createProduct(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(item, 'Product created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const item = await productService.updateProduct(req.user!.id, id, req.body);
      return res.status(200).json(ApiResponse.success(item, 'Product updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      await productService.deleteProduct(req.user!.id, id);
      return res.status(200).json(ApiResponse.success(null, 'Product deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const productController = new ProductController();
