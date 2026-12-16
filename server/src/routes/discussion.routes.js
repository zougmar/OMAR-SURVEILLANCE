import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { listThreads } from '../controllers/discussion.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';

export const discussionRouter = Router();

discussionRouter.use(authenticate, attachScope);
discussionRouter.get('/', authorize(PERMISSIONS.VIEW_ALL_PROJECTS), listThreads);
