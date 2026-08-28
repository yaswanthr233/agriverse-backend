import { notificationService } from '../services/notifications.service.js';
import { sseService } from '../services/sse.service.js';
import { ApiResponse } from '../utils/ApiResponse.js';

export class NotificationController {
  async getNotifications(req, res, next) {
    try {
      const list = await notificationService.getNotificationsForUser(req.user.id);
      res.status(200).json(ApiResponse.success(list));
    } catch (err) {
      next(err);
    }
  }

  async markAsRead(req, res, next) {
    try {
      const key = req.params.id;
      await notificationService.markAsRead(req.user.id, key);
      res.status(200).json(ApiResponse.success(null, 'Notification marked as read'));
    } catch (err) {
      next(err);
    }
  }

  async markAllAsRead(req, res, next) {
    try {
      const count = await notificationService.markAllAsRead(req.user.id);
      res.status(200).json(ApiResponse.success({ markedCount: count }, 'All notifications marked as read'));
    } catch (err) {
      next(err);
    }
  }

  subscribeSse(req, res) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');

    sseService.addClient(req.user.id, res);
  }
}

export const notificationController = new NotificationController();
