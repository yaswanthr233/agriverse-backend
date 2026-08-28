import { farmService } from '../services/farms.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class FarmController {
  async getMyFarm(req, res, next) {
    try {
      const farm = await farmService.getMyFarm(req.user.id);
      res.status(200).json(ApiResponse.success(farm));
    } catch (err) {
      next(err);
    }
  }

  async saveOrUpdateFarm(req, res, next) {
    try {
      const farm = await farmService.saveOrUpdateFarm(req.user.id, req.body);
      res.status(200).json(ApiResponse.success(farm, 'Farm profile saved successfully'));
    } catch (err) {
      next(err);
    }
  }
}

export const farmController = new FarmController();
