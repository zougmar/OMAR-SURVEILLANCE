import { Activity } from '../models/Activity.js';

export async function recordActivity({ type, actorId, messageKey, params = {} }) {
  return Activity.create({
    type,
    actor: actorId || null,
    messageKey,
    params,
  });
}
