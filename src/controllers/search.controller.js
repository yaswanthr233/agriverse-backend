import { searchService } from '../services/search.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class SearchController {
  async search(req, res, next) {
    try {
      const q = req.query.q || req.query.query || '';
      const types = req.query.types || 'products,schemes';
      const results = await searchService.search(q, types);
      res.status(200).json(ApiResponse.success(results));
    } catch (err) {
      next(err);
    }
  }
}

export const searchController = new SearchController();
