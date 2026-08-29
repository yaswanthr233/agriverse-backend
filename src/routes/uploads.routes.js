import { Router } from 'express';
import multer from 'multer';
import { uploadsController } from '../controllers/uploads.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';
import { BadRequestError } from '../utils/errors.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 5 * 1024 * 1024 }, // 5MB
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes((file.mimetype || '').toLowerCase())) {
      cb(null, true);
    } else {
      cb(new BadRequestError('Please upload a JPG, PNG, or WEBP image.'));
    }
  },
});

// Wrap multer to format MulterError (e.g. LIMIT_FILE_SIZE) as user-friendly BadRequestError
const handleUpload = (req, res, next) => {
  upload.single('file')(req, res, (err) => {
    if (err) {
      if (err instanceof multer.MulterError) {
        if (err.code === 'LIMIT_FILE_SIZE') {
          return next(new BadRequestError('Image must be smaller than 5 MB.'));
        }
        return next(new BadRequestError(err.message));
      }
      return next(err);
    }
    next();
  });
};

router.use(authenticate);

// Primary endpoint
router.post('/image', handleUpload, (req, res, next) =>
  uploadsController.uploadImage(req, res, next)
);

// Backward-compatible aliases
router.post('/', handleUpload, (req, res, next) =>
  uploadsController.uploadImage(req, res, next)
);

export default router;

