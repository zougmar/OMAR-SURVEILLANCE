import { asyncHandler } from '../middleware/asyncHandler.js';
import * as discussionService from '../services/discussion.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const listThreads = asyncHandler(async (req, res) => {
  sendSuccess(res, await discussionService.listThreads(req.scope));
});
