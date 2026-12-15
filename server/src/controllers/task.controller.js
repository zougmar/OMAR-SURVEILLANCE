import { asyncHandler } from '../middleware/asyncHandler.js';
import * as taskService from '../services/task.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await taskService.listTasks(req.user, req.scope, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await taskService.getTask(req.user, req.scope, req.validated.params.id));
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, await taskService.createTask(req.user, req.scope, req.validated.body), { status: 201 });
});

export const update = asyncHandler(async (req, res) => {
  sendSuccess(res, await taskService.updateTask(req.user, req.scope, req.validated.params.id, req.validated.body));
});

export const addWorkUpdate = asyncHandler(async (req, res) => {
  const update = await taskService.addWorkUpdate(req.user, req.scope, req.validated.params.id, {
    notes: req.validated.body.notes,
    file: req.file,
  });
  sendSuccess(res, update, { status: 201 });
});
