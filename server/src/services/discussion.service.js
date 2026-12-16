import { ERROR_CODES, formatPersonName } from '@omar/shared';
import { Message } from '../models/Message.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { User } from '../models/User.js';
import { toEmployeePublic, toMessage } from '../presenters/index.js';
import { ApiError } from '../utils/ApiError.js';
import { canViewTask } from './access.service.js';
import { canSeeProject } from './scope.service.js';
import { recordActivity } from './activity.service.js';
import { saveImage } from './storage.service.js';

const authorPopulate = {
  path: 'author',
  select: 'employee',
  populate: { path: 'employee', select: 'firstName lastName employeeCode jobTitle profileImage' },
};

async function requireVisibleProject(scope, id) {
  const project = await Project.findById(id).select('_id title');
  if (!project || !canSeeProject(scope, project)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  return project;
}

async function requireVisibleTask(user, scope, id) {
  const task = await Task.findById(id).select('_id project title');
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
  const message = await createMessage(user, { project: project._id, task: null }, input);
  await recordActivity({
    type: 'discussion.message',
    actorId: user._id,
    messageKey: 'activity.discussion.message',
    params: { name: formatPersonName(user.employee) || '—', title: project.title },
    data: { projectId: String(project._id) },
  });
  return message;
}

export async function listTaskMessages(user, scope, taskId) {
  const task = await requireVisibleTask(user, scope, taskId);
  return listMessages({ task: task._id });
}

export async function addTaskMessage(user, scope, taskId, input) {
  const task = await requireVisibleTask(user, scope, taskId);
  const message = await createMessage(user, { project: task.project, task: task._id }, input);
  await recordActivity({
    type: 'discussion.message',
    actorId: user._id,
    messageKey: 'activity.discussion.message',
    params: { name: formatPersonName(user.employee) || '—', title: task.title },
    data: { taskId: String(task._id), projectId: String(task.project) },
  });
  return message;
}

function personName(value) {
  return value?.firstName ? { firstName: value.firstName, lastName: value.lastName } : null;
}

export async function listThreads(scope) {
  const projectQuery = scope.level === 'company' ? {} : { _id: { $in: scope.projectIds } };
  const projects = await Project.find(projectQuery)
    .select('title projectCode status manager assignedTeam')
    .populate('manager', 'firstName lastName')
    .populate({ path: 'assignedTeam', select: 'name leader', populate: { path: 'leader', select: 'firstName lastName' } })
    .sort({ updatedAt: -1 })
    .limit(100);
  const projectIds = projects.map((project) => project._id);
  const [tasks, grouped] = await Promise.all([
    Task.find({ project: { $in: projectIds } }).select('title status dueDate project').sort({ updatedAt: -1 }),
    Message.aggregate([
      { $match: { project: { $in: projectIds } } },
      { $sort: { createdAt: -1 } },
      {
        $group: {
          _id: { project: '$project', task: '$task' },
          messageCount: { $sum: 1 },
          body: { $first: '$body' },
          createdAt: { $first: '$createdAt' },
          imageKey: { $first: '$image.key' },
          author: { $first: '$author' },
        },
      },
    ]),
  ]);
  const authors = await User.find({ _id: { $in: grouped.map((row) => row.author).filter(Boolean) } })
    .select('employee')
    .populate('employee', 'firstName lastName employeeCode jobTitle profileImage');
  const authorById = new Map(authors.map((author) => [String(author._id), author]));

  function preview(projectId, taskId) {
    const row = grouped.find((item) => String(item._id.project) === String(projectId)
      && String(item._id.task || '') === String(taskId || ''));
    if (!row) return { messageCount: 0, lastMessage: null };
    const employee = authorById.get(String(row.author))?.employee;
    return {
      messageCount: row.messageCount,
      lastMessage: {
        body: row.body || '',
        createdAt: row.createdAt,
        hasImage: Boolean(row.imageKey),
        author: employee?.firstName ? toEmployeePublic(employee) : null,
      },
    };
  }

  function projectDetails(project) {
    return {
      id: String(project._id),
      title: project.title,
      projectCode: project.projectCode,
      status: project.status,
      manager: personName(project.manager),
      team: project.assignedTeam?.name || null,
      teamLeader: personName(project.assignedTeam?.leader),
    };
  }

  const projectThreads = projects.map((project) => ({
    id: `${project._id}:project`,
    kind: 'project',
    project: projectDetails(project),
    task: null,
    ...preview(project._id, null),
  }));
  const taskThreads = tasks.flatMap((task) => {
    const stats = preview(task.project, task._id);
    if (!stats.messageCount) return [];
    const project = projects.find((item) => String(item._id) === String(task.project));
    if (!project) return [];
    return [{
      id: `${task.project}:${task._id}`,
      kind: 'task',
      project: projectDetails(project),
      task: {
        id: String(task._id),
        title: task.title,
        status: task.status,
        dueDate: task.dueDate || null,
      },
      ...stats,
    }];
  });

  return [...projectThreads, ...taskThreads].sort((left, right) => {
    const leftTime = left.lastMessage ? new Date(left.lastMessage.createdAt).getTime() : 0;
    const rightTime = right.lastMessage ? new Date(right.lastMessage.createdAt).getTime() : 0;
    return rightTime - leftTime;
  });
}
