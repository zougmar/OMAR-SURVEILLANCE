import { ROLES } from '@omar/shared';
import { User } from '../models/User.js';
import { publish } from '../sockets/emitter.js';
import { canSeeEmployee, resolveScope } from './scope.service.js';

export async function emitTracking(event, employee, payload, actorUserId) {
  const userIds = new Set();
  if (actorUserId) userIds.add(String(actorUserId));
  const subjectId = employee?._id || employee;
  const subjectUser = subjectId
    ? await User.findOne({ employee: subjectId, isActive: true }).select('_id')
    : null;
  if (subjectUser) userIds.add(String(subjectUser._id));
  const watchers = await User.find({
    isActive: true,
    role: { $in: [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.TEAM_LEADER] },
  }).select('_id role employee');
  for (const watcher of watchers) {
    const scope = await resolveScope(watcher);
    if (canSeeEmployee(scope, subjectId)) userIds.add(String(watcher._id));
  }
  publish(event, payload, { userIds: [...userIds], includeLeadership: false });
}
