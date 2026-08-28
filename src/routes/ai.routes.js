import { Router } from 'express';
import multer from 'multer';
import { z } from 'zod';
import { aiController } from '../controllers/ai.controller.js';
import { optionalAuthenticate } from '../middleware/auth.middleware.js';
import { aiRateLimiter } from '../middleware/aiRateLimit.middleware.js';
import { validateRequest } from '../middleware/validation.middleware.js';
import { BadRequestError } from '../utils/errors.js';

const router = Router();

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB limit
  fileFilter: (_req, file, cb) => {
    const allowed = ['image/jpeg', 'image/jpg', 'image/png', 'image/webp'];
    if (allowed.includes(file.mimetype)) {
      cb(null, true);
    } else {
      cb(new BadRequestError('Only JPEG, PNG, and WebP images are supported'));
    }
  },
});

const chatSchema = z.object({
  message: z.string().min(1, 'Message cannot be empty').max(4000, 'Message cannot exceed 4000 characters'),
  language: z.string().optional(),
  conversationId: z.string().optional(),
  image: z.string().optional(),
  context: z.any().optional(),
  pageContext: z.any().optional(),
});

// AI Health Check Endpoint
router.get('/health', (req, res, next) => aiController.health(req, res, next));

// Chat endpoint (handles message, language, userContext, RAG tools, Gemini, n8n)
router.post(
  '/chat',
  aiRateLimiter,
  optionalAuthenticate,
  validateRequest({ body: chatSchema }),
  (req, res, next) => aiController.chat(req, res, next)
);

// Analyze Image endpoint (Gemini Vision multimodal crop disease detection)
router.post(
  '/analyze-image',
  aiRateLimiter,
  optionalAuthenticate,
  upload.single('image'),
  (req, res, next) => aiController.analyzeImage(req, res, next)
);

// Backward-compatible scan endpoint
router.post(
  '/scan',
  aiRateLimiter,
  optionalAuthenticate,
  upload.single('image'),
  (req, res, next) => aiController.scan(req, res, next)
);

// Recommend crops
router.post('/recommend-crops', optionalAuthenticate, (req, res, next) =>
  aiController.recommendCrops(req, res, next)
);
router.get('/crop-recommendation', optionalAuthenticate, (req, res, next) =>
  aiController.recommendCrops(req, res, next)
);

// Memory endpoints
router.delete('/memory/:conversationId', (req, res, next) =>
  aiController.clearMemory(req, res, next)
);
router.post('/memory/clear', (req, res, next) =>
  aiController.clearMemory(req, res, next)
);
router.get('/memory/:conversationId', (req, res, next) =>
  aiController.getHistory(req, res, next)
);

export default router;
