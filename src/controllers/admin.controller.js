import { adminService } from '../services/admin.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class AdminController {
  async getDashboardStats(_req, res, next) {
    try {
      const stats = await adminService.getDashboardStats();
      res.status(200).json(ApiResponse.success(stats));
    } catch (err) {
      next(err);
    }
  }

  async listUsers(req, res, next) {
    try {
      const { role, search, page, size } = req.query;
      const p = page !== undefined ? parseInt(page, 10) : 0;
      const s = size !== undefined ? parseInt(size, 10) : 20;

      const result = await adminService.listUsers(role, search, p, s);
      res.status(200).json(
        ApiResponse.paginated(result.content, result.totalElements, result.number, result.size)
      );
    } catch (err) {
      next(err);
    }
  }

  async getUser(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const user = await adminService.getUser(id);
      res.status(200).json(ApiResponse.success(user));
    } catch (err) {
      next(err);
    }
  }

  async setUserActive(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const { active } = req.body;
      const updated = await adminService.setUserActive(id, active);
      res.status(200).json(ApiResponse.success(updated, `User account ${active ? 'activated' : 'suspended'}`));
    } catch (err) {
      next(err);
    }
  }

  async restoreUser(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const restored = await adminService.restoreUser(id);
      res.status(200).json(ApiResponse.success(restored, 'User restored successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteUser(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await adminService.deleteUser(id);
      res.status(200).json(ApiResponse.success(null, 'User deleted successfully'));
    } catch (err) {
      next(err);
    }
  }

  async listSellers(_req, res, next) {
    try {
      const sellers = await adminService.listSellers();
      res.status(200).json(ApiResponse.success(sellers));
    } catch (err) {
      next(err);
    }
  }

  async listProducts(req, res, next) {
    try {
      const { category, active, search, page, size } = req.query;
      const p = page !== undefined ? parseInt(page, 10) : 0;
      const s = size !== undefined ? parseInt(size, 10) : 20;
      const isActive = active !== undefined ? active === 'true' : undefined;

      const result = await adminService.listProducts(category, isActive, search, p, s);
      res.status(200).json(
        ApiResponse.paginated(result.content, result.totalElements, result.number, result.size)
      );
    } catch (err) {
      next(err);
    }
  }

  async getProduct(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const product = await adminService.getProduct(id);
      res.status(200).json(ApiResponse.success(product));
    } catch (err) {
      next(err);
    }
  }

  async setProductActive(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const { active } = req.body;
      const updated = await adminService.setProductActive(id, active);
      res.status(200).json(ApiResponse.success(updated, `Product listing ${active ? 'activated' : 'deactivated'}`));
    } catch (err) {
      next(err);
    }
  }

  async listOrders(req, res, next) {
    try {
      const { status, search, page, size } = req.query;
      const p = page !== undefined ? parseInt(page, 10) : 0;
      const s = size !== undefined ? parseInt(size, 10) : 20;

      const result = await adminService.listOrders(status, search, p, s);
      res.status(200).json(
        ApiResponse.paginated(result.content, result.totalElements, result.number, result.size)
      );
    } catch (err) {
      next(err);
    }
  }

  async getOrder(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const order = await adminService.getOrder(id);
      res.status(200).json(ApiResponse.success(order));
    } catch (err) {
      next(err);
    }
  }
}

export const adminController = new AdminController();
