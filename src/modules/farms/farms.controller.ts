import { Request, Response, NextFunction } from 'express';
import { farmService } from './farms.service';
import { ApiResponse } from '../../common/ApiResponse';

export class FarmController {
  async getMyFarm(req: Request, res: Response, next: NextFunction) {
    try {
      const farm = await farmService.getMyFarm(req.user!.id);
      return res.status(200).json(ApiResponse.success(farm, 'Farm details retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async saveFarm(req: Request, res: Response, next: NextFunction) {
    try {
      const farm = await farmService.saveOrUpdateFarm(req.user!.id, req.body);
      return res.status(200).json(ApiResponse.success(farm, 'Farm profile updated successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const farmController = new FarmController();
