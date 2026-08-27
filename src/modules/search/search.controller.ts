import { Request, Response, NextFunction } from 'express';
import { searchService } from './search.service';
import { ApiResponse } from '../../common/ApiResponse';

export class SearchController {
  async search(req: Request, res: Response, next: NextFunction) {
    try {
      const q = (req.query.q as string) || '';
      const types = (req.query.types as string) || 'products,schemes';

      const results = await searchService.search(q, types);
      return res.status(200).json(ApiResponse.success(results, 'Search completed successfully'));
    } catch (error) {
      next(error);
    }
  }
}

export const searchController = new SearchController();
