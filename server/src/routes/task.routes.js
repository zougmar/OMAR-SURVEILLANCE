import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { addMessage, addWorkUpdate, create, getOne, list, listMessages, listWorkUpdates, update } from '../controllers/task.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { uploadImage } from '../middleware/upload.js';
import { validate } from '../middleware/validate.js';
import { createTaskRequest, idRequest, listRequest, messageRequest, updateTaskRequest, workUpdateRequest } from '../validators/index.js';

export const taskRouter = Router();
taskRouter.use(authenticate, attachScope);
taskRouter.get(
  '/',
  authorize(PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.MANAGE_PROJECTS),
  validate(listRequest),
  list,
);
taskRouter.post('/', authorize(PERMISSIONS.ASSIGN_TASKS), validate(createTaskRequest), create);
taskRouter.get(
  '/:id',
  authorize(PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.MANAGE_PROJECTS),
  validate(idRequest),
  getOne,
);
taskRouter.patch(
  '/:id',
  authorize(PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.VALIDATE_TASKS, PERMISSIONS.SUBMIT_WORK_UPDATES, PERMISSIONS.MANAGE_PROJECTS),
  validate(updateTaskRequest),
  update,
);
taskRouter.get(
  '/:id/messages',
  authorize(PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.MANAGE_PROJECTS),
  validate(idRequest),
  listMessages,
);
taskRouter.post(
  '/:id/messages',
  authorize(PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.SUBMIT_WORK_UPDATES, PERMISSIONS.MANAGE_PROJECTS),
  uploadImage.single('image'),
  validate(messageRequest),
  addMessage,
);
taskRouter.get(
  '/:id/work-updates',
  authorize(PERMISSIONS.VIEW_ASSIGNED_TASKS, PERMISSIONS.ASSIGN_TASKS, PERMISSIONS.MANAGE_PROJECTS),
  validate(idRequest),
  listWorkUpdates,
);
taskRouter.post(
  '/:id/work-updates',
  authorize(PERMISSIONS.SUBMIT_WORK_UPDATES),
  uploadImage.single('image'),
  validate(workUpdateRequest),
  addWorkUpdate,
);
