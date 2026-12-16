import { asyncHandler } from '../middleware/asyncHandler.js';
import * as discussionService from '../services/discussion.service.js';
import * as projectService from '../services/project.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await projectService.listProjects(req.scope, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.getProject(req.scope, req.validated.params.id));
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.createProject(req.user, req.validated.body), { status: 201 });
});

export const update = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.updateProject(req.user, req.scope, req.validated.params.id, req.validated.body));
});

export const checkInCode = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.issueCheckInCode(req.scope, req.validated.params.id));
});

export const updateStatus = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.updateProjectStatus(req.user, req.scope, req.validated.params.id, req.validated.body.status));
});

export const listMessages = asyncHandler(async (req, res) => {
  sendSuccess(res, await discussionService.listProjectMessages(req.scope, req.validated.params.id));
});

export const addMessage = asyncHandler(async (req, res) => {
  sendSuccess(res, await discussionService.addProjectMessage(req.user, req.scope, req.validated.params.id, {
    body: req.validated.body.body,
    file: req.file,
  }), { status: 201 });
});

export const listPhotos = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.listProjectPhotos(req.scope, req.validated.params.id));
});

export const addPhoto = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.addProjectPhoto(req.user, req.scope, req.validated.params.id, {
    notes: req.validated.body.notes,
    file: req.file,
  }), { status: 201 });
});
