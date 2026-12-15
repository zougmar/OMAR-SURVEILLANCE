import { PERMISSIONS, SOCKET_EVENTS, SOCKET_ROOM, hasPermission, objectIdSchema } from '@omar/shared';
import { Server } from 'socket.io';
import { z } from 'zod';
import { env } from '../config/env.js';
import { Project } from '../models/Project.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { includesId, resolveScope } from '../services/scope.service.js';
import { verifyAccessToken } from '../services/token.service.js';
import { logger } from '../utils/logger.js';
import { setIo } from './emitter.js';

const roomJoinSchema = z.object({
  type: z.enum(['project', 'team', 'user']),
  id: objectIdSchema,
}).strict();

async function canJoin(socketUser, requested) {
  const scope = await resolveScope({ role: socketUser.role, employee: socketUser.employeeId });
  if (requested.type === 'user') return requested.id === socketUser.id;
  if (requested.type === 'project') {
    if (scope.level === 'company') return Boolean(await Project.exists({ _id: requested.id }));
    return includesId(scope.projectIds, requested.id);
  }
  if (requested.type === 'team') {
    const allowed = hasPermission(socketUser.role, PERMISSIONS.VIEW_TEAMS)
      || hasPermission(socketUser.role, PERMISSIONS.MANAGE_TEAMS);
    if (!allowed) return false;
    if (scope.level === 'company') return Boolean(await Team.exists({ _id: requested.id }));
    return includesId(scope.teamIds, requested.id);
  }
  return false;
}

export function initSocket(httpServer) {
  const io = new Server(httpServer, {
    cors: {
      origin(origin, callback) {
        if (!origin || env.corsOrigins.includes(origin)) {
          callback(null, true);
          return;
        }
        callback(new Error('Origin not allowed'));
      },
      credentials: true,
    },
  });

  io.use(async (socket, next) => {
    try {
      const token = socket.handshake.auth?.token;
      if (!token) {
        next(new Error('UNAUTHORIZED'));
        return;
      }
      const payload = verifyAccessToken(token);
      const user = await User.findById(payload.sub).select('role isActive employee');
      if (!user || !user.isActive) {
        next(new Error('UNAUTHORIZED'));
        return;
      }
      socket.user = {
        id: String(user._id),
        role: user.role,
        employeeId: user.employee ? String(user.employee) : null,
      };
      next();
    } catch {
      next(new Error('UNAUTHORIZED'));
    }
  });

  io.on('connection', async (socket) => {
    socket.join(SOCKET_ROOM.user(socket.user.id));
    socket.join(SOCKET_ROOM.role(socket.user.role));
    try {
      const scope = await resolveScope({ role: socket.user.role, employee: socket.user.employeeId });
      for (const projectId of scope.projectIds) {
        socket.join(SOCKET_ROOM.project(projectId));
      }
    } catch (error) {
      logger.error('Unable to join socket rooms', error.message);
    }

    socket.on('room:join', async (payload, ack) => {
      const respond = typeof ack === 'function' ? ack : () => {};
      const parsed = roomJoinSchema.safeParse(payload);
      if (!parsed.success) {
        respond({ ok: false, code: 'VALIDATION_ERROR' });
        return;
      }
      const allowed = await canJoin(socket.user, parsed.data);
      if (!allowed) {
        respond({ ok: false, code: 'FORBIDDEN' });
        return;
      }
      socket.join(SOCKET_ROOM[parsed.data.type](parsed.data.id));
      respond({ ok: true });
    });

    for (const event of Object.values(SOCKET_EVENTS)) {
      socket.on(event, () => {
        socket.emit('error:forbidden', { code: 'FORBIDDEN' });
      });
    }

    socket.on('disconnect', () => {
      logger.info(`Socket disconnected for user ${socket.user.id}`);
    });
  });

  setIo(io);
  return io;
}
