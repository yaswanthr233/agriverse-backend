import { Request, Response, NextFunction } from 'express';
import { vetService } from './vets.service';
import { ApiResponse } from '../../common/ApiResponse';

export class VetController {
  async listVets(_req: Request, res: Response, next: NextFunction) {
    try {
      const vets = await vetService.listVets();
      return res.status(200).json(ApiResponse.success(vets, 'Veterinarians retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const vetController = new VetController();
