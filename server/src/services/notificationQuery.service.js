import { ERROR_CODES } from '@omar/shared';
import { Notification } from '../models/Notification.js';
import { toNotification } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage } from '../utils/pagination.js';

export async function listNotifications(user, query) {
  const page = getPage(query);
  const filter = { recipient: user._id };
  const [items, total] = await Promise.all([
    Notification.find(filter).sort({ createdAt: -1 }).skip(page.skip).limit(page.limit),
    Notification.countDocuments(filter),
  ]);
  return {
    items: items.map(toNotification),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}

export async function unreadCount(user) {
  const count = await Notification.countDocuments({ recipient: user._id, readAt: null });
  return { count };
}

export async function markAllRead(user) {
  await Notification.updateMany({ recipient: user._id, readAt: null }, { $set: { readAt: new Date() } });
  return { count: 0 };
}

export async function markNotificationRead(user, id) {
  const notification = await Notification.findOneAndUpdate(
    { _id: id, recipient: user._id },
    { $set: { readAt: new Date() } },
    { new: true },
  );
  if (!notification) throw new ApiError(404, 'Notification not found', ERROR_CODES.NOT_FOUND);
  return toNotification(notification);
}
