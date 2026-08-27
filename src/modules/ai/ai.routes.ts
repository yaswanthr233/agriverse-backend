import { Router } from 'express';
import multer from 'multer';
import { aiController } from './ai.controller';
import { optionalAuthenticate } from '../../middleware/auth.middleware';

const upload = multer({
  storage: multer.memoryStorage(),
  limits: { fileSize: 10 * 1024 * 1024 }, // 10MB
});

const router = Router();

router.use(optionalAuthenticate);

router.post('/chat', aiController.chat);
router.post('/scan', upload.single('image'), aiController.scan);
router.post('/recommend-crops', aiController.recommendCrops);

export default router;
