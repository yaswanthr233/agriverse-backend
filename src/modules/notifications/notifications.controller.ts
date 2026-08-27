import { Request, Response, NextFunction } from 'express';
import { notificationService } from './notifications.service';
import { sseService } from '../../services/sse.service';
import { ApiResponse } from '../../common/ApiResponse';

export class NotificationController {
  async getNotifications(req: Request, res: Response, next: NextFunction) {
    try {
      const list = await notificationService.getNotificationsForUser(req.user!.id);
      return res.status(200).json(ApiResponse.success(list, 'Notifications retrieved successfully'));
    } catch (error) {
      next(error);
    }
  }

  async markAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const { notificationId } = req.params;
      await notificationService.markAsRead(req.user!.id, notificationId);
      return res.status(200).json(
        ApiResponse.success(
          { id: notificationId, read: 'true' },
          'Notification marked as read'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async markAllAsRead(req: Request, res: Response, next: NextFunction) {
    try {
      const marked = await notificationService.markAllAsRead(req.user!.id);
      return res.status(200).json(
        ApiResponse.success(
          { marked },
          'All notifications marked as read'
        )
      );
    } catch (error) {
      next(error);
    }
  }

  async streamNotifications(req: Request, res: Response) {
    res.setHeader('Content-Type', 'text/event-stream');
    res.setHeader('Cache-Control', 'no-cache');
    res.setHeader('Connection', 'keep-alive');
    res.setHeader('X-Accel-Buffering', 'no');
    res.flushHeaders?.();

    sseService.addClient(req.user!.id, res);
  }
}

export const notificationController = new NotificationController();
