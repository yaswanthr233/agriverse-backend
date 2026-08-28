import { vetService } from '../services/vets.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class VetController {
  async listVets(_req, res, next) {
    try {
      const vets = await vetService.listVets();
      res.status(200).json(ApiResponse.success(vets));
    } catch (err) {
      next(err);
    }
  }
}

export const vetController = new VetController();
