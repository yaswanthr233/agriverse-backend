import { livestockService } from '../services/livestock.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class LivestockController {
  async getMyLivestock(req, res, next) {
    try {
      const list = await livestockService.getMyLivestock(req.user.id);
      res.status(200).json(ApiResponse.success(list));
    } catch (err) {
      next(err);
    }
  }

  async getMarketplace(req, res, next) {
    try {
      const page = req.query.page !== undefined ? parseInt(req.query.page, 10) : 0;
      const size = req.query.size !== undefined ? parseInt(req.query.size, 10) : 10;
      const result = await livestockService.getMarketplace(page, size);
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
      const item = await livestockService.getById(id);
      res.status(200).json(ApiResponse.success(item));
    } catch (err) {
      next(err);
    }
  }

  async addLivestock(req, res, next) {
    try {
      const item = await livestockService.addLivestock(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(item, 'Livestock added successfully'));
    } catch (err) {
      next(err);
    }
  }

  async updateLivestock(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const item = await livestockService.updateLivestock(req.user.id, id, req.body);
      res.status(200).json(ApiResponse.success(item, 'Livestock updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteLivestock(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await livestockService.deleteLivestock(req.user.id, id);
      res.status(200).json(ApiResponse.success(null, 'Livestock deleted successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const livestockController = new LivestockController();
