import { SOCKET_EVENTS } from '@omar/shared';
import { Notification } from '../models/Notification.js';
import { User } from '../models/User.js';
import { toNotification } from '../presenters/index.js';
import { publish } from '../sockets/emitter.js';

function deliver(notification) {
  publish(SOCKET_EVENTS.NOTIFICATION_NEW, toNotification(notification), {
    userId: String(notification.recipient),
    includeLeadership: false,
  });
}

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
  deliver(notification);
  return notification;
}

export async function notifyEveryone({ actorId, type, titleKey, bodyKey, params = {}, data = {} }) {
  const users = await User.find({ isActive: true }).select('_id');
  const recipients = users
    .map((user) => user._id)
    .filter((id) => String(id) !== String(actorId || ''));
  if (!recipients.length) return [];
  const notifications = await Notification.insertMany(recipients.map((recipient) => ({
    recipient,
    type,
    titleKey,
    bodyKey,
    params,
    data,
  })));
  for (const notification of notifications) deliver(notification);
  return notifications;
}
