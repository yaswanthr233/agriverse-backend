import { schemeService } from '../services/schemes.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class SchemeController {
  async getSchemes(req, res, next) {
    try {
      const userId = req.user?.id;
      const schemes = await schemeService.getSchemesForUser(userId);
      res.status(200).json(ApiResponse.success(schemes));
    } catch (err) {
      next(err);
    }
  }

  async apply(req, res, next) {
    try {
      const schemeId = BigInt(req.params.id);
      const result = await schemeService.apply(req.user.id, schemeId);
      res.status(200).json(ApiResponse.success(result, 'Scheme application submitted successfully'));
    } catch (err) {
      next(err);
    }
  }

  async listAllSchemes(_req, res, next) {
    try {
      const schemes = await schemeService.listAllSchemes();
      res.status(200).json(ApiResponse.success(schemes));
    } catch (err) {
      next(err);
    }
  }

  async createScheme(req, res, next) {
    try {
      const created = await schemeService.createScheme(req.body);
      res.status(201).json(ApiResponse.success(created, 'Government scheme created successfully'));
    } catch (err) {
      next(err);
    }
  }

  async updateScheme(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const updated = await schemeService.updateScheme(id, req.body);
      res.status(200).json(ApiResponse.success(updated, 'Government scheme updated successfully'));
    } catch (err) {
      next(err);
    }
  }

  async deleteScheme(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      await schemeService.deleteScheme(id);
      res.status(200).json(ApiResponse.success(null, 'Government scheme deleted successfully'));
    } catch (err) {
      next(err);
    }
  }

  async toggleHighlight(req, res, next) {
    try {
      const id = BigInt(req.params.id);
      const { highlight } = req.body;
      const updated = await schemeService.toggleHighlight(id, highlight);
      res.status(200).json(ApiResponse.success(updated, 'Scheme highlight status updated'));
    } catch (err) {
      next(err);
    }
  }
}

export const schemeController = new SchemeController();
