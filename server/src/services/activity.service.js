import { Activity } from '../models/Activity.js';
import { notifyEveryone } from './notification.service.js';

export async function recordActivity({ type, actorId, messageKey, params = {}, data = {} }) {
  const activity = await Activity.create({
    type,
    actor: actorId || null,
    messageKey,
    params,
  });
  if (type !== 'auth.login') {
    await notifyEveryone({
      actorId,
      type,
      titleKey: 'notifications.changeTitle',
      bodyKey: messageKey,
      params,
      data,
    });
  }
  return activity;
}
