import { Router } from 'express';
import { notificationController } from '../controllers/notifications.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

router.get('/', (req, res, next) => notificationController.getNotifications(req, res, next));
router.get('/stream', (req, res) => notificationController.subscribeSse(req, res));

router.put('/:id/read', (req, res, next) => notificationController.markAsRead(req, res, next));
router.post('/:id/read', (req, res, next) => notificationController.markAsRead(req, res, next));

router.put('/read-all', (req, res, next) => notificationController.markAllAsRead(req, res, next));
router.post('/read-all', (req, res, next) => notificationController.markAllAsRead(req, res, next));

export default router;
