import { Router } from 'express';
import { paymentController } from './payments.controller';
import { authenticate, optionalAuthenticate } from '../../middleware/auth.middleware';

const router = Router();

router.get('/config', optionalAuthenticate, paymentController.getConfig);
router.post('/razorpay/create-order', authenticate, paymentController.createRazorpayOrder);

export default router;
