import fs from 'fs/promises';
import { ERROR_CODES } from '@omar/shared';
import { Employee } from '../models/Employee.js';
import { Message } from '../models/Message.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { WorkUpdate } from '../models/WorkUpdate.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewTask } from './access.service.js';
import { canSeeEmployee, canSeeProject } from './scope.service.js';
import { resolveImagePath } from './storage.service.js';

function mimeFor(key) {
  if (key.endsWith('.png')) return 'image/png';
  if (key.endsWith('.webp')) return 'image/webp';
  return 'image/jpeg';
}

export async function openStoredImage(user, scope, key) {
  const employee = await Employee.findOne({ profileImage: key }).select('+profileImageData +profileImageType');
  if (employee) {
    if (!canSeeEmployee(scope, employee)) {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
    if (employee.profileImageData?.length) {
      return { buffer: employee.profileImageData, mimeType: employee.profileImageType || mimeFor(key) };
    }
    const filePath = resolveImagePath(key);
    try {
      await fs.access(filePath);
    } catch {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
    return { filePath, mimeType: mimeFor(key) };
  }
  const message = await Message.findOne({ 'image.key': key }).select('+image.data');
  if (message) return openMessageImage(user, scope, message, key);
  return openWorkImage(user, scope, key);
}

async function openMessageImage(user, scope, message, key) {
  if (message.task) {
    const task = await Task.findById(message.task);
    if (!task || !canViewTask(user, scope, task)) {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
  } else {
    const project = await Project.findById(message.project);
    if (!project || !canSeeProject(scope, project)) {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
  }
  if (message.image?.data?.length) {
    return { buffer: message.image.data, mimeType: message.image.mimeType || mimeFor(key) };
  }
  const filePath = resolveImagePath(key);
  try {
    await fs.access(filePath);
  } catch {
    throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  }
  return { filePath, mimeType: message.image?.mimeType || mimeFor(key) };
}

export async function openWorkImage(user, scope, key) {
  const update = await WorkUpdate.findOne({ 'image.key': key }).select('+image.data');
  if (!update) throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  if (update.task) {
    const task = await Task.findById(update.task);
    if (!task || !canViewTask(user, scope, task)) {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
  } else {
    const project = await Project.findById(update.project);
    if (!project || !canSeeProject(scope, project)) {
      throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
    }
  }
  if (update.image?.data?.length) {
    return { buffer: update.image.data, mimeType: update.image.mimeType || mimeFor(key) };
  }
  const filePath = resolveImagePath(key);
  try {
    await fs.access(filePath);
  } catch {
    throw new ApiError(404, 'File not found', ERROR_CODES.NOT_FOUND);
  }
  return { filePath, mimeType: update.image.mimeType || mimeFor(key) };
}
