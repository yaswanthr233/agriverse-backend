import { Request, Response, NextFunction } from 'express';
import { aiService } from './ai.service';
import { ApiResponse } from '../../common/ApiResponse';

export class AiController {
  async chat(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await aiService.chat(req.body.message);
      return res.status(200).json(ApiResponse.success(result, 'AI response generated'));
    } catch (error) {
      next(error);
    }
  }

  async scan(req: Request, res: Response, next: NextFunction) {
    try {
      const type = (req.body.type || req.query.type as string) || 'crop';
      const file = req.file;
      const result = await aiService.scan(type, file!);
      return res.status(200).json(ApiResponse.success(result, 'Disease scan completed'));
    } catch (error) {
      next(error);
    }
  }

  async recommendCrops(req: Request, res: Response, next: NextFunction) {
    try {
      const result = await aiService.recommendCrops(req.body);
      return res.status(200).json(ApiResponse.success(result, 'Crop recommendations generated'));
    } catch (error) {
      next(error);
    }
  }
}

export const aiController = new AiController();
