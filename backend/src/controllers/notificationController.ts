import { Response } from 'express';
import { prisma } from '../config/prisma.js';
import { AuthenticatedRequest } from '../types/index.js';
import { sendSuccess, sendError } from '../utils/response.js';

export async function getNotifications(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    const [notifications, unreadCount] = await Promise.all([
      prisma.notification.findMany({
        where: { userId },
        orderBy: { createdAt: 'desc' },
        take: 50,
      }),
      prisma.notification.count({ where: { userId, isRead: false } }),
    ]);

    return sendSuccess(res, { notifications, unreadCount });
  } catch (error: any) {
    return sendError(res, 'FETCH_NOTIFICATIONS_FAILED', error.message || 'Failed to fetch notifications', 500);
  }
}

export async function markAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const { id } = req.params;
    const userId = req.user.id;

    const notification = await prisma.notification.findUnique({ where: { id } });
    if (!notification) return sendError(res, 'NOT_FOUND', 'Notification not found', 404);
    if (notification.userId !== userId) return sendError(res, 'FORBIDDEN', 'Access denied', 403);

    const updated = await prisma.notification.update({
      where: { id },
      data: { isRead: true },
    });

    return sendSuccess(res, updated, 'Notification marked as read');
  } catch (error: any) {
    return sendError(res, 'UPDATE_FAILED', error.message || 'Failed to update notification', 500);
  }
}

export async function markAllAsRead(req: AuthenticatedRequest, res: Response) {
  try {
    if (!req.user) return sendError(res, 'UNAUTHORIZED', 'Authentication required', 401);

    const userId = req.user.id;

    await prisma.notification.updateMany({
      where: { userId, isRead: false },
      data: { isRead: true },
    });

    return sendSuccess(res, null, 'All notifications marked as read');
  } catch (error: any) {
    return sendError(res, 'UPDATE_ALL_FAILED', error.message || 'Failed to mark notifications', 500);
  }
}
