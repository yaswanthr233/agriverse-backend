import { Request, Response, NextFunction } from 'express';
import { cropService } from './crops.service';
import { ApiResponse } from '../../common/ApiResponse';

export class CropController {
  async getMyCrops(req: Request, res: Response, next: NextFunction) {
    try {
      const crops = await cropService.getMyCrops(req.user!.id);
      return res.status(200).json(ApiResponse.success(crops, 'Crops retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async addCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const crop = await cropService.addCrop(req.user!.id, req.body);
      return res.status(201).json(ApiResponse.success(crop, 'Crop added successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const cropId = BigInt(req.params.id);
      const crop = await cropService.updateCrop(req.user!.id, cropId, req.body);
      return res.status(200).json(ApiResponse.success(crop, 'Crop updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteCrop(req: Request, res: Response, next: NextFunction) {
    try {
      const cropId = BigInt(req.params.id);
      await cropService.deleteCrop(req.user!.id, cropId);
      return res.status(200).json(ApiResponse.success(null, 'Crop deleted successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const cropController = new CropController();
