import { asyncHandler } from '../middleware/asyncHandler.js';
import * as notificationService from '../services/notificationQuery.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await notificationService.listNotifications(req.user, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});

export const unreadCount = asyncHandler(async (req, res) => {
  sendSuccess(res, await notificationService.unreadCount(req.user));
});

export const markAllRead = asyncHandler(async (req, res) => {
  sendSuccess(res, await notificationService.markAllRead(req.user));
});

export const markRead = asyncHandler(async (req, res) => {
  sendSuccess(res, await notificationService.markNotificationRead(req.user, req.validated.params.id));
});
