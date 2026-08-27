import { Request, Response, NextFunction } from 'express';
import { livestockService } from './livestock.service';
import { ApiResponse } from '../../common/ApiResponse';

export class LivestockController {
  async getMyLivestock(req: Request, res: Response, next: NextFunction) {
    try {
      const list = await livestockService.getMyLivestock(req.user!.id);
      return res.status(200).json(ApiResponse.success(list, 'Livestock retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getMarketplace(req: Request, res: Response, next: NextFunction) {
    try {
      const page = parseInt((req.query.page as string) || '0', 10);
      const size = parseInt((req.query.size as string) || '10', 10);
      const pageResult = await livestockService.getMarketplace(page, size);
      return res.status(200).json(ApiResponse.success(pageResult, 'Marketplace livestock retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async getById(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const item = await livestockService.getById(id);
      return res.status(200).json(ApiResponse.success(item, 'Livestock details retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async addLivestock(req: Request, res: Response, next: NextFunction) {
    try {
      const item = await livestockService.addLivestock(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(item, 'Livestock added successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateLivestock(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const item = await livestockService.updateLivestock(req.user!.id, id, req.body);
      return res.status(200).json(ApiResponse.success(item, 'Livestock updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteLivestock(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      await livestockService.deleteLivestock(req.user!.id, id);
      return res.status(200).json(ApiResponse.success(null, 'Livestock deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const livestockController = new LivestockController();
