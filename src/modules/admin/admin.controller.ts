import { Request, Response, NextFunction } from 'express';
import { adminService } from './admin.service';
import { ApiResponse } from '../../common/ApiResponse';
import { OrderStatus, Role } from '../../common/constants';

export class AdminController {
  async dashboard(_req: Request, res: Response, next: NextFunction) {
    try {
      const stats = await adminService.getDashboardStats();
      return res.status(200).json(ApiResponse.success(stats, 'Admin dashboard statistics retrieved'));
    } catch (error) {
      next(error);
    }
  }

  async listUsers(req: Request, res: Response, next: NextFunction) {
    try {
      const role = req.query.role as Role | undefined;
      const search = req.query.search as string | undefined;
      const page = parseInt((req.query.page as string) || '0', 10);
      const size = parseInt((req.query.size as string) || '20', 10);

      const result = await adminService.listUsers(role, search, page, size);
      return res.status(200).json(ApiResponse.success(result, 'Users retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const user = await adminService.getUser(id);
      return res.status(200).json(ApiResponse.success(user, 'User details retrieved'));
    } catch (error) {
      next(error);
    }
  }

  async setUserActive(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const active = req.query.active === 'true';
      const user = await adminService.setUserActive(id, active);
      return res.status(200).json(
        ApiResponse.success(user, active ? 'User account enabled' : 'User account disabled')
      );
    } catch (error) {
      next(error);
    }
  }

  async listSellers(_req: Request, res: Response, next: NextFunction) {
    try {
      const sellers = await adminService.listSellers();
      return res.status(200).json(ApiResponse.success(sellers, 'Sellers retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async listProducts(req: Request, res: Response, next: NextFunction) {
    try {
      const category = req.query.category as string | undefined;
      const active = req.query.active !== undefined ? req.query.active === 'true' : undefined;
      const search = req.query.search as string | undefined;
      const page = parseInt((req.query.page as string) || '0', 10);
      const size = parseInt((req.query.size as string) || '20', 10);

      const result = await adminService.listProducts(category, active, search, page, size);
      return res.status(200).json(ApiResponse.success(result, 'Products retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getProduct(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const product = await adminService.getProduct(id);
      return res.status(200).json(ApiResponse.success(product, 'Product details retrieved'));
    } catch (error) {
      next(error);
    }
  }

  async setProductActive(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const active = req.query.active === 'true';
      const product = await adminService.setProductActive(id, active);
      return res.status(200).json(
        ApiResponse.success(product, active ? 'Product enabled' : 'Product disabled')
      );
    } catch (error) {
      next(error);
    }
  }

  async listOrders(req: Request, res: Response, next: NextFunction) {
    try {
      const status = req.query.status as OrderStatus | undefined;
      const search = req.query.search as string | undefined;
      const page = parseInt((req.query.page as string) || '0', 10);
      const size = parseInt((req.query.size as string) || '20', 10);

      const result = await adminService.listOrders(status, search, page, size);
      return res.status(200).json(ApiResponse.success(result, 'Orders retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getOrder(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const order = await adminService.getOrder(id);
      return res.status(200).json(ApiResponse.success(order, 'Order details retrieved'));
    } catch (error) {
      next(error);
    }
  }

  async restoreUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const user = await adminService.restoreUser(id);
      return res.status(200).json(ApiResponse.success(user, 'User account restored'));
    } catch (error) {
      next(error);
    }
  }

  async deleteUser(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      await adminService.deleteUser(id);
      return res.status(200).json(ApiResponse.success(null, 'User account deleted'));
    } catch (error) {
      next(error);
    }
  }
}

export const adminController = new AdminController();
