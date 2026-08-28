import { Router } from 'express';
import { marketController } from '../controllers/market.controller.js';

const router = Router();

router.get('/', (req, res, next) => marketController.getLatestPrices(req, res, next));

export default router;
