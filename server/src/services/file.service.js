import fs from 'fs/promises';
import { ERROR_CODES } from '@omar/shared';
import { Task } from '../models/Task.js';
import { WorkUpdate } from '../models/WorkUpdate.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewTask } from './access.service.js';
import { resolveImagePath } from './storage.service.js';

export async function openWorkImage(user, scope, key) {
  const filePath = resolveImagePath(key);
  const update = await WorkUpdate.findOne({ 'image.key': key });
  if (!update) throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  const task = await Task.findById(update.task);
  if (!task || !canViewTask(user, scope, task)) {
    throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  }
  try {
    await fs.access(filePath);
  } catch {
    throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  }
  return { filePath, mimeType: update.image.mimeType || 'application/octet-stream' };
}
