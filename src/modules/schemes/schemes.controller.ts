import { Request, Response, NextFunction } from 'express';
import { schemeService } from './schemes.service';
import { ApiResponse } from '../../common/ApiResponse';

export class SchemeController {
  async getSchemesForUser(req: Request, res: Response, next: NextFunction) {
    try {
      const schemes = await schemeService.getSchemesForUser(req.user!.id);
      return res.status(200).json(ApiResponse.success(schemes, 'Government schemes retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async apply(req: Request, res: Response, next: NextFunction) {
    try {
      const schemeId = BigInt(req.params.id);
      const app = await schemeService.apply(req.user!.id, schemeId);
      return res.status(200).json(ApiResponse.success(app, 'Application submitted successfully'));
    } catch (error) {
      next(error);
    }
  }

  // Admin controllers
  async listAllSchemes(_req: Request, res: Response, next: NextFunction) {
    try {
      const schemes = await schemeService.listAllSchemes();
      return res.status(200).json(ApiResponse.success(schemes, 'Schemes retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async createScheme(req: Request, res: Response, next: NextFunction) {
    try {
      const scheme = await schemeService.createScheme(req.body);
      return res.status(201).json(ApiResponse.success(scheme, 'Scheme created successfully'));
    } catch (error) {
      next(error);
    }
  }

  async updateScheme(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const scheme = await schemeService.updateScheme(id, req.body);
      return res.status(200).json(ApiResponse.success(scheme, 'Scheme updated successfully'));
    } catch (error) {
      next(error);
    }
  }

  async deleteScheme(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      await schemeService.deleteScheme(id);
      return res.status(200).json(ApiResponse.success(null, 'Scheme deleted successfully'));
    } catch (error) {
      next(error);
    }
  }

  async toggleHighlight(req: Request, res: Response, next: NextFunction) {
    try {
      const id = BigInt(req.params.id);
      const highlight = req.query.highlight === 'true';
      const scheme = await schemeService.toggleHighlight(id, highlight);
      return res.status(200).json(
        ApiResponse.success(
          scheme,
          highlight ? 'Scheme highlighted' : 'Scheme unhighlighted'
        )
      );
    } catch (error) {
      next(error);
    }
  }
}

export const schemeController = new SchemeController();
