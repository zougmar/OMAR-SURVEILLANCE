import { asyncHandler } from '../middleware/asyncHandler.js';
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
  sendSuccess(res, await projectService.updateProject(req.scope, req.validated.params.id, req.validated.body));
});

export const checkInCode = asyncHandler(async (req, res) => {
  sendSuccess(res, await projectService.issueCheckInCode(req.scope, req.validated.params.id));
});
