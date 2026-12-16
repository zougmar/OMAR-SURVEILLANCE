import { asyncHandler } from '../middleware/asyncHandler.js';
import * as discussionService from '../services/discussion.service.js';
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

export const listMessages = asyncHandler(async (req, res) => {
  sendSuccess(res, await discussionService.listTaskMessages(req.user, req.scope, req.validated.params.id));
});

export const addMessage = asyncHandler(async (req, res) => {
  sendSuccess(res, await discussionService.addTaskMessage(req.user, req.scope, req.validated.params.id, {
    body: req.validated.body.body,
    file: req.file,
  }), { status: 201 });
});

export const listWorkUpdates = asyncHandler(async (req, res) => {
  sendSuccess(res, await taskService.listWorkUpdates(req.user, req.scope, req.validated.params.id));
});

export const addWorkUpdate = asyncHandler(async (req, res) => {
  const update = await taskService.addWorkUpdate(req.user, req.scope, req.validated.params.id, {
    notes: req.validated.body.notes,
    file: req.file,
  });
  sendSuccess(res, update, { status: 201 });
});
