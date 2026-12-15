import crypto from 'crypto';
import { ERROR_CODES, SOCKET_EVENTS } from '@omar/shared';
import { Client } from '../models/Client.js';
import { Employee } from '../models/Employee.js';
import { Project } from '../models/Project.js';
import { Team } from '../models/Team.js';
import { toProject } from '../presenters/index.js';
import { publish } from '../sockets/emitter.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage, searchFilter } from '../utils/pagination.js';
import { recordActivity } from './activity.service.js';
import { canSeeProject } from './scope.service.js';
import { nextCode } from './sequence.service.js';

function projectQuery(scope, query) {
  const filter = {
    ...searchFilter(query.q, ['title', 'projectCode', 'description', 'address.city']),
  };
  if (scope.level !== 'company') filter._id = { $in: scope.projectIds };
  return filter;
}

export async function listProjects(scope, query) {
  const page = getPage(query);
  const filter = projectQuery(scope, query);
  const [items, total] = await Promise.all([
    Project.find(filter)
      .populate('client', 'name')
      .populate('assignedTeam', 'name')
      .populate('manager', 'firstName lastName employeeCode jobTitle profileImage')
      .sort({ updatedAt: -1 })
      .skip(page.skip)
      .limit(page.limit),
    Project.countDocuments(filter),
  ]);
  return {
    items: items.map(toProject),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}

export async function getProject(scope, id) {
  const project = await Project.findById(id)
    .populate('client', 'name')
    .populate('assignedTeam', 'name')
    .populate('manager', 'firstName lastName employeeCode jobTitle profileImage');
  if (!project || !canSeeProject(scope, project)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  return toProject(project);
}

async function requireManager(managerId) {
  const manager = await Employee.findById(managerId).select('_id');
  if (!manager) throw new ApiError(404, 'Project manager not found', ERROR_CODES.NOT_FOUND);
  return manager._id;
}

export async function createProject(actor, input) {
  const managerId = await requireManager(input.managerId);
  if (input.assignedTeamId) {
    const team = await Team.findById(input.assignedTeamId).select('_id');
    if (!team) throw new ApiError(404, 'Team not found', ERROR_CODES.NOT_FOUND);
  }
  let clientId = null;
  if (input.clientName) {
    const client = await Client.create({ name: input.clientName });
    clientId = client._id;
  }
  const project = await Project.create({
    projectCode: await nextCode('project', 'PRJ'),
    title: input.title,
    description: input.description || '',
    client: clientId,
    address: { line: input.address || '', city: input.city || '' },
    ...(input.coordinates ? { coordinates: input.coordinates } : {}),
    serviceType: input.serviceType,
    assignedTeam: input.assignedTeamId || null,
    manager: managerId,
    startDate: input.startDate || null,
    expectedEndDate: input.expectedEndDate || null,
    status: input.status,
    progress: 0,
    createdBy: actor._id,
    checkInToken: crypto.randomBytes(24).toString('base64url'),
  });
  await recordActivity({
    type: 'project.created',
    actorId: actor._id,
    messageKey: 'activity.project.created',
    params: { title: project.title },
  });
  publish(SOCKET_EVENTS.PROJECT_UPDATED, {
    id: String(project._id),
    status: project.status,
    progress: project.progress,
  }, { projectId: String(project._id), teamId: project.assignedTeam ? String(project.assignedTeam) : undefined });
  return getProject({ level: 'company', projectIds: [] }, project._id);
}

export async function updateProject(scope, id, input) {
  const existing = await Project.findById(id);
  if (!existing || !canSeeProject(scope, existing)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  if (
    input.status === undefined
    && input.progress === undefined
    && input.description === undefined
    && input.managerId === undefined
  ) {
    throw new ApiError(400, 'No changes were provided', ERROR_CODES.VALIDATION_ERROR);
  }
  if (input.status !== undefined) existing.status = input.status;
  if (input.progress !== undefined) existing.progress = input.progress;
  if (input.description !== undefined) existing.description = input.description;
  if (input.managerId !== undefined) existing.manager = await requireManager(input.managerId);
  await existing.save();
  publish(SOCKET_EVENTS.PROJECT_UPDATED, {
    id: String(existing._id),
    status: existing.status,
    progress: existing.progress,
  }, {
    projectId: String(existing._id),
    teamId: existing.assignedTeam ? String(existing.assignedTeam) : undefined,
  });
  return getProject(scope, existing._id);
}

export async function issueCheckInCode(scope, id) {
  const existing = await Project.findById(id);
  if (!existing || !canSeeProject(scope, existing)) {
    throw new ApiError(404, 'Project not found', ERROR_CODES.NOT_FOUND);
  }
  if (!existing.checkInToken) {
    existing.checkInToken = crypto.randomBytes(24).toString('base64url');
    await existing.save();
  }
  return {
    payload: `OMAR1:${existing.checkInToken}`,
    title: existing.title,
    projectCode: existing.projectCode,
    address: existing.address?.line || '',
    city: existing.address?.city || '',
  };
}
