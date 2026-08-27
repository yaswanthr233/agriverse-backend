import { Request, Response } from 'express';
import { ApiResponse } from '../common/ApiResponse';

export function notFoundHandler(_req: Request, res: Response) {
  return res
    .status(404)
    .json(ApiResponse.error('The requested endpoint or resource was not found', 'NOT_FOUND'));
}
