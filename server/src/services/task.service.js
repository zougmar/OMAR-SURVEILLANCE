import { ERROR_CODES, PERMISSIONS, SOCKET_EVENTS, TASK_STATUSES, hasPermission } from '@omar/shared';
import { Employee } from '../models/Employee.js';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { WorkUpdate } from '../models/WorkUpdate.js';
import { toTask, toWorkUpdate } from '../presenters/index.js';
import { publish } from '../sockets/emitter.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage, searchFilter } from '../utils/pagination.js';
import { canUpdateTask, canViewTask } from './access.service.js';
import { recordActivity } from './activity.service.js';
import { notifyUser } from './notification.service.js';
import { canSeeProject } from './scope.service.js';
import { saveImage } from './storage.service.js';

const taskPopulate = [
  { path: 'project', select: 'title projectCode assignedTeam' },
  { path: 'assignedEmployees', select: 'firstName lastName employeeCode jobTitle profileImage phone email employmentStatus hireDate team' },
];

function listFilter(user, scope, query) {
  const filter = { ...searchFilter(query.q, ['title', 'description']) };
  if (scope.level === 'company') return filter;
  if (!hasPermission(user.role, PERMISSIONS.ASSIGN_TASKS)) {
    filter.assignedEmployees = scope.employeeId;
    return filter;
  }
  filter.project = { $in: scope.projectIds };
  return filter;
}

async function loadTask(id) {
  return Task.findById(id).populate(taskPopulate);
}

async function recomputeProgress(projectId) {
  const tasks = await Task.find({
    project: projectId,
    status: { $ne: TASK_STATUSES.CANCELLED },
  }).select('status');
  if (!tasks.length) return;
  const completed = tasks.filter((task) => task.status === TASK_STATUSES.COMPLETED).length;
  const progress = Math.round((completed / tasks.length) * 100);
  await Project.findByIdAndUpdate(projectId, { progress });
  publish(SOCKET_EVENTS.PROJECT_UPDATED, { id: String(projectId), progress }, { projectId: String(projectId) });
}

async function usersForEmployees(employeeIds) {
  if (!employeeIds.length) return [];
  return User.find({ employee: { $in: employeeIds }, isActive: true }).select('_id employee');
}

export async function listTasks(user, scope, query) {
  const page = getPage(query);
  const filter = listFilter(user, scope, query);
  const [items, total] = await Promise.all([
    Task.find(filter).populate(taskPopulate).sort({ dueDate: 1, createdAt: -1 }).skip(page.skip).limit(page.limit),
    Task.countDocuments(filter),
  ]);
  return {
    items: items.map((task) => toTask(task, scope)),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}

export async function getTask(user, scope, id) {
  const task = await loadTask(id);
  if (!task || !canViewTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  return toTask(task, scope);
}

export async function createTask(actor, scope, input) {
  const project = await Project.findById(input.projectId).select('_id title assignedTeam');
  if (!project || !canSeeProject(scope, project)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  const assigneeIds = [...new Set(input.assignedEmployeeIds || [])];
  if (assigneeIds.length) {
    const found = await Employee.countDocuments({ _id: { $in: assigneeIds } });
    if (found !== assigneeIds.length) {
      throw new ApiError(400, 'One or more employees do not exist', ERROR_CODES.VALIDATION_ERROR);
    }
  }
  const task = await Task.create({
    title: input.title,
    description: input.description || '',
    project: project._id,
    assignedEmployees: assigneeIds,
    priority: input.priority,
    status: input.status,
    dueDate: input.dueDate || null,
    createdBy: actor._id,
  });
  await recordActivity({
    type: 'task.created',
    actorId: actor._id,
    messageKey: 'activity.task.created',
    params: { title: task.title },
  });
  const recipients = await usersForEmployees(assigneeIds);
  await Promise.all(recipients.map((recipient) => notifyUser({
    recipientId: recipient._id,
    type: 'task.assigned',
    titleKey: 'notifications.taskAssignedTitle',
    bodyKey: 'notifications.taskAssignedBody',
    params: { taskTitle: task.title },
    data: { taskId: String(task._id), projectId: String(project._id) },
  })));
  publish(SOCKET_EVENTS.TASK_UPDATED, {
    id: String(task._id),
    projectId: String(project._id),
    status: task.status,
  }, { projectId: String(project._id) });
  await recomputeProgress(project._id);
  return getTask(actor, scope, task._id);
}

export async function updateTask(user, scope, id, input) {
  const task = await Task.findById(id);
  if (!task || !canUpdateTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  const canAssign = hasPermission(user.role, PERMISSIONS.ASSIGN_TASKS);
  const editsAssignment = ['title', 'description', 'projectId', 'assignedEmployeeIds', 'dueDate']
    .some((key) => input[key] !== undefined);
  if (editsAssignment && !canAssign) {
    throw new ApiError(403, 'You cannot edit this task', ERROR_CODES.FORBIDDEN);
  }
  if (input.priority && !canAssign && !hasPermission(user.role, PERMISSIONS.MANAGE_PROJECTS)) {
    throw new ApiError(403, 'You cannot change task priority', ERROR_CODES.FORBIDDEN);
  }
  const hasChange = ['status', 'completionNotes', 'priority', 'title', 'description', 'projectId', 'assignedEmployeeIds', 'dueDate']
    .some((key) => input[key] !== undefined);
  if (!hasChange) {
    throw new ApiError(400, 'No changes were provided', ERROR_CODES.VALIDATION_ERROR);
  }
  const previousAssignees = new Set((task.assignedEmployees || []).map((item) => String(item)));
  const previousProjectId = String(task.project);
  if (input.projectId && input.projectId !== previousProjectId) {
    const project = await Project.findById(input.projectId).select('_id assignedTeam');
    if (!project || !canSeeProject(scope, project)) {
      throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
    }
    task.project = project._id;
  }
  let assigneeIds = null;
  if (input.assignedEmployeeIds !== undefined) {
    assigneeIds = [...new Set(input.assignedEmployeeIds)];
    if (assigneeIds.length) {
      const found = await Employee.countDocuments({ _id: { $in: assigneeIds } });
      if (found !== assigneeIds.length) {
        throw new ApiError(400, 'One or more employees do not exist', ERROR_CODES.VALIDATION_ERROR);
      }
    }
    task.assignedEmployees = assigneeIds;
  }
  if (input.title !== undefined) task.title = input.title;
  if (input.description !== undefined) task.description = input.description;
  if (input.dueDate !== undefined) task.dueDate = input.dueDate || null;
  if (input.status !== undefined) task.status = input.status;
  if (input.completionNotes !== undefined) task.completionNotes = input.completionNotes;
  if (input.priority !== undefined) task.priority = input.priority;
  await task.save();
  const added = (assigneeIds || []).filter((employeeId) => !previousAssignees.has(String(employeeId)));
  if (added.length) {
    const recipients = await usersForEmployees(added);
    await Promise.all(recipients.map((recipient) => notifyUser({
      recipientId: recipient._id,
      type: 'task.assigned',
      titleKey: 'notifications.taskAssignedTitle',
      bodyKey: 'notifications.taskAssignedBody',
      params: { taskTitle: task.title },
      data: { taskId: String(task._id), projectId: String(task.project) },
    })));
  }
  await recordActivity({
    type: 'task.updated',
    actorId: user._id,
    messageKey: 'activity.task.updated',
    params: { title: task.title },
  });
  publish(SOCKET_EVENTS.TASK_UPDATED, {
    id: String(task._id),
    projectId: String(task.project),
    status: task.status,
  }, { projectId: String(task.project) });
  await recomputeProgress(task.project);
  if (String(task.project) !== previousProjectId) await recomputeProgress(previousProjectId);
  return getTask(user, scope, task._id);
}

export async function listWorkUpdates(user, scope, taskId) {
  const task = await Task.findById(taskId);
  if (!task || !canViewTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  const updates = await WorkUpdate.find({ task: task._id })
    .populate('employee', 'firstName lastName employeeCode jobTitle profileImage')
    .sort({ createdAt: -1 })
    .limit(30);
  return updates.map(toWorkUpdate);
}

export async function addWorkUpdate(user, scope, taskId, { notes, file }) {
  if (!notes && !file) {
    throw new ApiError(400, 'Add a note or a photo', ERROR_CODES.VALIDATION_ERROR);
  }
  if (file && !hasPermission(user.role, PERMISSIONS.UPLOAD_PROJECT_PHOTOS)) {
    throw new ApiError(403, 'You cannot upload project photos', ERROR_CODES.FORBIDDEN);
  }
  const task = await Task.findById(taskId);
  if (!task || !canUpdateTask(user, scope, task) && !canViewTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  if (!canViewTask(user, scope, task)) {
    throw new ApiError(404, 'Task not found', ERROR_CODES.NOT_FOUND);
  }
  const assigned = (task.assignedEmployees || []).some((item) => String(item) === String(scope.employeeId));
  const canSubmit = hasPermission(user.role, PERMISSIONS.SUBMIT_WORK_UPDATES)
    && (assigned || hasPermission(user.role, PERMISSIONS.VALIDATE_TASKS) || scope.level === 'company');
  if (!canSubmit) {
    throw new ApiError(403, 'You cannot submit a work update for this task', ERROR_CODES.FORBIDDEN);
  }
  const image = file ? await saveImage(file) : null;
  const update = await WorkUpdate.create({
    task: task._id,
    project: task.project,
    author: user._id,
    employee: scope.employeeId,
    notes: notes || '',
    image: image || undefined,
  });
  await recordActivity({
    type: 'work_update.created',
    actorId: user._id,
    messageKey: 'activity.work_update.created',
    params: { title: task.title },
  });
  const project = await Project.findById(task.project).select('assignedTeam title');
  if (project?.assignedTeam) {
    const team = await Team.findById(project.assignedTeam).select('leader');
    if (team?.leader) {
      const leader = await User.findOne({ employee: team.leader, isActive: true }).select('_id');
      if (leader && String(leader._id) !== String(user._id)) {
        await notifyUser({
          recipientId: leader._id,
          type: 'work.update',
          titleKey: 'notifications.workUpdateTitle',
          bodyKey: 'notifications.workUpdateBody',
          params: { taskTitle: task.title },
          data: { taskId: String(task._id), projectId: String(task.project) },
        });
      }
    }
  }
  publish(SOCKET_EVENTS.WORK_UPDATE, {
    id: String(update._id),
    taskId: String(task._id),
    projectId: String(task.project),
  }, { projectId: String(task.project) });
  return toWorkUpdate(update);
}
