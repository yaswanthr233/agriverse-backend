"use strict";
Object.defineProperty(exports, "__esModule", { value: true });
exports.notificationController = exports.NotificationController = void 0;
const notifications_service_1 = require("./notifications.service");
const sse_service_1 = require("../../services/sse.service");
const ApiResponse_1 = require("../../common/ApiResponse");
class NotificationController {
    async getNotifications(req, res, next) {
        try {
            const list = await notifications_service_1.notificationService.getNotificationsForUser(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success(list, 'Notifications retrieved successfully'));
        }
        catch (error) {
            next(error);
        }
    }
    async markAsRead(req, res, next) {
        try {
            const { notificationId } = req.params;
            await notifications_service_1.notificationService.markAsRead(req.user.id, notificationId);
            return res.status(200).json(ApiResponse_1.ApiResponse.success({ id: notificationId, read: 'true' }, 'Notification marked as read'));
        }
        catch (error) {
            next(error);
        }
    }
    async markAllAsRead(req, res, next) {
        try {
            const marked = await notifications_service_1.notificationService.markAllAsRead(req.user.id);
            return res.status(200).json(ApiResponse_1.ApiResponse.success({ marked }, 'All notifications marked as read'));
        }
        catch (error) {
            next(error);
        }
    }
    async streamNotifications(req, res) {
        res.setHeader('Content-Type', 'text/event-stream');
        res.setHeader('Cache-Control', 'no-cache');
        res.setHeader('Connection', 'keep-alive');
        res.setHeader('X-Accel-Buffering', 'no');
        res.flushHeaders?.();
        sse_service_1.sseService.addClient(req.user.id, res);
    }
}
exports.NotificationController = NotificationController;
exports.notificationController = new NotificationController();
