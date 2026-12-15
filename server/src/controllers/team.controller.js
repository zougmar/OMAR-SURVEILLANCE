import { asyncHandler } from '../middleware/asyncHandler.js';
import * as teamService from '../services/team.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await teamService.listTeams(req.scope, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await teamService.getTeam(req.scope, req.validated.params.id));
});

export const create = asyncHandler(async (req, res) => {
  sendSuccess(res, await teamService.createTeam(req.validated.body), { status: 201 });
});

export const update = asyncHandler(async (req, res) => {
  sendSuccess(res, await teamService.updateTeam(req.validated.params.id, req.validated.body));
});
