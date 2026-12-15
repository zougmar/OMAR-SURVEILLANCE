import { ROLES, SOCKET_ROOM } from '@omar/shared';

let io = null;

export function setIo(server) {
  io = server;
}

export function getIo() {
  return io;
}

export function emitTo(room, event, payload) {
  if (!io) return;
  io.to(room).emit(event, payload);
}

export function publish(event, payload, targets = {}) {
  if (!io) return;
  if (targets.userId) emitTo(SOCKET_ROOM.user(targets.userId), event, payload);
  if (targets.projectId) emitTo(SOCKET_ROOM.project(targets.projectId), event, payload);
  if (targets.teamId) emitTo(SOCKET_ROOM.team(targets.teamId), event, payload);
  for (const userId of targets.userIds || []) emitTo(SOCKET_ROOM.user(userId), event, payload);
  if (targets.includeLeadership !== false) {
    emitTo(SOCKET_ROOM.role(ROLES.OWNER), event, payload);
    emitTo(SOCKET_ROOM.role(ROLES.ADMIN), event, payload);
  }
}
