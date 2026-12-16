import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { checkInCode, create, getOne, list, update } from '../controllers/project.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { createProjectRequest, idRequest, listRequest, updateProjectRequest } from '../validators/index.js';

export const projectRouter = Router();
projectRouter.use(authenticate, attachScope);
projectRouter.get(
  '/',
  authorize(PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS),
  validate(listRequest),
  list,
);
projectRouter.post('/', authorize(PERMISSIONS.MANAGE_PROJECTS), validate(createProjectRequest), create);
projectRouter.get(
  '/:id',
  authorize(PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS),
  validate(idRequest),
  getOne,
);
projectRouter.post(
  '/:id/check-in-code',
  authorize(
    PERMISSIONS.MANAGE_PROJECTS,
    PERMISSIONS.MANAGE_ASSIGNED_PROJECTS,
    PERMISSIONS.VIEW_ALL_PROJECTS,
    PERMISSIONS.VIEW_ASSIGNED_PROJECTS,
  ),
  validate(idRequest),
  checkInCode,
);
projectRouter.patch(
  '/:id',
  authorize(PERMISSIONS.MANAGE_PROJECTS, PERMISSIONS.MANAGE_ASSIGNED_PROJECTS),
  validate(updateProjectRequest),
  update,
);
