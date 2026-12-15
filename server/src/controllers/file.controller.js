import { asyncHandler } from '../middleware/asyncHandler.js';
import * as fileService from '../services/file.service.js';

export const open = asyncHandler(async (req, res) => {
  const file = await fileService.openWorkImage(req.user, req.scope, req.validated.params.key);
  res.setHeader('Content-Type', file.mimeType);
  res.setHeader('Cache-Control', 'private, max-age=3600');
  res.setHeader('X-Content-Type-Options', 'nosniff');
  res.sendFile(file.filePath);
});
