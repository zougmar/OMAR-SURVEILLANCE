import { SOCKET_EVENTS } from '@omar/shared';
import { Notification } from '../models/Notification.js';
import { publish } from '../sockets/emitter.js';

export async function notifyUser({ recipientId, type, titleKey, bodyKey, params = {}, data = {} }) {
  if (!recipientId) return null;
  const notification = await Notification.create({
    recipient: recipientId,
    type,
    titleKey,
    bodyKey,
    params,
    data,
  });
  publish(SOCKET_EVENTS.NOTIFICATION_NEW, {
    id: String(notification._id),
    titleKey,
    bodyKey,
    params,
  }, { userId: String(recipientId), includeLeadership: false });
  return notification;
}
