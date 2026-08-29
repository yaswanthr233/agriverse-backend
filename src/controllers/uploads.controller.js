import { storageService } from '../services/storage.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';
import { BadRequestError, ForbiddenError } from '../utils/errors.js';
import { Role } from '../utils/constants.js';

export class UploadsController {
  async uploadImage(req, res, next) {
    try {
      if (!req.file) {
        throw new BadRequestError('No image file uploaded');
      }

      const folder = (req.body?.folder || req.query?.folder || 'products').toLowerCase();
      const userRole = req.user?.role;
      const userId = req.user?.id;

      // Role check based on folder destination
      if (folder === 'products') {
        if (userRole !== Role.SELLER && userRole !== Role.ADMIN) {
          throw new ForbiddenError('Only sellers and admins can upload product images');
        }
      } else if (folder === 'livestock' || folder === 'farms' || folder === 'crops') {
        if (userRole !== Role.FARMER && userRole !== Role.ADMIN) {
          throw new ForbiddenError('Only farmers and admins can upload farm/livestock images');
        }
      } else if (folder === 'profiles') {
        // Any authenticated user can upload their profile photo
      } else if (folder === 'disease-detection') {
        // Any authenticated user can upload crop photos for disease detection
      }

      const reqBaseUrl = `${req.protocol}://${req.get('host')}`;
      const result = await storageService.uploadImage(req.file, {
        userId,
        folder,
        reqBaseUrl,
      });

      console.log(
        `[Uploads] Image uploaded for user ${userId} (${userRole}) to ${result.provider}: ${result.url}`
      );

      return res.status(201).json(ApiResponse.success(result, 'Image uploaded successfully', 201));
    } catch (err) {
      next(err);
    }
  }
}

export const uploadsController = new UploadsController();
