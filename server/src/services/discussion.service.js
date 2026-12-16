import { ERROR_CODES } from '@omar/shared';
import { Message } from '../models/Message.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { toMessage } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewTask } from './access.service.js';
import { canSeeProject } from './scope.service.js';
import { saveImage } from './storage.service.js';

const authorPopulate = {
  path: 'author',
  select: 'employee',
  populate: { path: 'employee', select: 'firstName lastName employeeCode jobTitle profileImage' },
};

async function requireVisibleProject(scope, id) {
  const project = await Project.findById(id).select('_id');
  if (!project || !canSeeProject(scope, project)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  return project;
}

async function requireVisibleTask(user, scope, id) {
  const task = await Task.findById(id).select('_id project');
  if (!task || !canViewTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  return task;
}

async function listMessages(filter) {
  const messages = await Message.find(filter).populate(authorPopulate).sort({ createdAt: 1 }).limit(100);
  return messages.map(toMessage);
}

export async function listProjectMessages(scope, projectId) {
  await requireVisibleProject(scope, projectId);
  return listMessages({ project: projectId, task: null });
}

async function createMessage(user, fields, { body = '', file } = {}) {
  const text = String(body || '').trim();
  if (!text && !file) {
    throw new ApiError(400, 'Add a message or a photo', ERROR_CODES.VALIDATION_ERROR);
  }
  const image = file ? await saveImage(file) : undefined;
  const message = await Message.create({
    ...fields,
    author: user._id,
    body: text,
    ...(image ? { image } : {}),
  });
  await message.populate(authorPopulate);
  return toMessage(message);
}

export async function addProjectMessage(user, scope, projectId, input) {
  const project = await requireVisibleProject(scope, projectId);
  return createMessage(user, { project: project._id, task: null }, input);
}

export async function listTaskMessages(user, scope, taskId) {
  const task = await requireVisibleTask(user, scope, taskId);
  return listMessages({ task: task._id });
}

export async function addTaskMessage(user, scope, taskId, input) {
  const task = await requireVisibleTask(user, scope, taskId);
  return createMessage(user, { project: task.project, task: task._id }, input);
}
