import { Router } from 'express';
import { marketPriceController } from './market.controller';

const router = Router();

// Public endpoint
router.get('/', marketPriceController.getPrices);

export default router;
