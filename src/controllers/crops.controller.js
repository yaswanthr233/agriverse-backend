import { cropService } from '../services/crops.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class CropController {
  async getMyCrops(req, res, next) {
    try {
      const crops = await cropService.getMyCrops(req.user.id);
      res.status(200).json(ApiResponse.success(crops));
    } catch (err) {
      next(err);
    }
  }

  async addCrop(req, res, next) {
    try {
      const crop = await cropService.addCrop(req.user.id, req.body);
      res.status(201).json(ApiResponse.success(crop, 'Crop added successfully'));
    } catch (err) {
      next(err);
    }
  }

  async updateCrop(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const crop = await cropService.updateCrop(req.user.id, id, req.body);
      res.status(200).json(ApiResponse.success(crop, 'Crop updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteCrop(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await cropService.deleteCrop(req.user.id, id);
      res.status(200).json(ApiResponse.success(null, 'Crop deleted successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const cropController = new CropController();
