import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { addMessage, addPhoto, checkInCode, create, getOne, list, listMessages, listPhotos, update, updateStatus } from '../controllers/project.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { uploadImage } from '../middleware/upload.js';
import { createProjectRequest, idRequest, listRequest, messageRequest, projectStatusRequest, updateProjectRequest, workUpdateRequest } from '../validators/index.js';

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
projectRouter.patch(
  '/:id/status',
  authorize(
    PERMISSIONS.MANAGE_PROJECTS,
    PERMISSIONS.MANAGE_ASSIGNED_PROJECTS,
    PERMISSIONS.VIEW_ALL_PROJECTS,
    PERMISSIONS.VIEW_ASSIGNED_PROJECTS,
    PERMISSIONS.SUBMIT_WORK_UPDATES,
  ),
  validate(projectStatusRequest),
  updateStatus,
);
projectRouter.get(
  '/:id/messages',
  authorize(PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS),
  validate(idRequest),
  listMessages,
);
projectRouter.post(
  '/:id/messages',
  authorize(PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS, PERMISSIONS.SUBMIT_WORK_UPDATES),
  uploadImage.single('image'),
  validate(messageRequest),
  addMessage,
);
projectRouter.get(
  '/:id/photos',
  authorize(PERMISSIONS.VIEW_ALL_PROJECTS, PERMISSIONS.VIEW_ASSIGNED_PROJECTS),
  validate(idRequest),
  listPhotos,
);
projectRouter.post(
  '/:id/photos',
  authorize(PERMISSIONS.SUBMIT_WORK_UPDATES, PERMISSIONS.MANAGE_PROJECTS, PERMISSIONS.MANAGE_ASSIGNED_PROJECTS),
  uploadImage.single('image'),
  validate(workUpdateRequest),
  addPhoto,
);
