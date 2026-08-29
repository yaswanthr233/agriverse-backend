import { Router } from 'express';
import { notificationController } from '../controllers/notifications.controller.js';
import { authenticate } from '../middleware/auth.middleware.js';

const router = Router();

router.use(authenticate);

// List & unread count
router.get('/', (req, res, next) => notificationController.getNotifications(req, res, next));
router.get('/unread-count', (req, res, next) => notificationController.getUnreadCount(req, res, next));
router.get('/unread', (req, res, next) => notificationController.getUnreadCount(req, res, next));
router.get('/stream', (req, res) => notificationController.subscribeSse(req, res));

// Mark read
router.patch('/read-all', (req, res, next) => notificationController.markAllAsRead(req, res, next));
router.put('/read-all', (req, res, next) => notificationController.markAllAsRead(req, res, next));
router.post('/read-all', (req, res, next) => notificationController.markAllAsRead(req, res, next));

router.patch('/:id/read', (req, res, next) => notificationController.markAsRead(req, res, next));
router.put('/:id/read', (req, res, next) => notificationController.markAsRead(req, res, next));
router.post('/:id/read', (req, res, next) => notificationController.markAsRead(req, res, next));

// Dismiss / delete
router.delete('/:id', (req, res, next) => notificationController.deleteNotification(req, res, next));
router.delete('/', (req, res, next) => notificationController.clearAll(req, res, next));

export default router;
