import { Router } from 'express';
import { list, markAllRead, markRead, unreadCount } from '../controllers/notification.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { validate } from '../middleware/validate.js';
import { idRequest, listRequest } from '../validators/index.js';

export const notificationRouter = Router();
notificationRouter.use(authenticate);
notificationRouter.get('/', validate(listRequest), list);
notificationRouter.get('/unread-count', unreadCount);
notificationRouter.patch('/read-all', markAllRead);
notificationRouter.patch('/:id/read', validate(idRequest), markRead);
