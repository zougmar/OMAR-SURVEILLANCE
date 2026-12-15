import { ROLES } from '@omar/shared';
import { Project } from '../models/Project.js';
import { Task } from '../models/Task.js';
import { Team } from '../models/Team.js';
import { idOf } from '../models/common.js';

export function employeeIdOf(user) {
  if (!user?.employee) return null;
  return user.employee._id || user.employee.id || user.employee;
}

export async function resolveScope(user) {
  const employeeId = employeeIdOf(user);
  if (user.role === ROLES.OWNER || user.role === ROLES.ADMIN) {
    return {
      level: 'company',
      employeeId,
      teamIds: [],
      projectIds: [],
      directoryIds: null,
    };
  }

  if (!employeeId) {
    return {
      level: user.role === ROLES.TECHNICIAN ? 'self' : 'team',
      employeeId: null,
      teamIds: [],
      projectIds: [],
      directoryIds: [],
    };
  }

  const teams = await Team.find({
    isActive: true,
    $or: [{ leader: employeeId }, { members: employeeId }],
  }).select('_id members leader');
  const teamIds = teams.map((team) => team._id);
  const directory = new Set([String(employeeId)]);
  if (user.role !== ROLES.TECHNICIAN) {
    for (const team of teams) {
      if (team.leader) directory.add(String(team.leader));
      for (const member of team.members || []) directory.add(String(member));
    }
  }
  const teamProjects = teamIds.length
    ? await Project.find({ assignedTeam: { $in: teamIds } }).select('_id')
    : [];
  const taskProjects = await Task.find({ assignedEmployees: employeeId }).distinct('project');
  const projectIds = [...new Map(
    [...teamProjects.map((project) => project._id), ...taskProjects]
      .filter(Boolean)
      .map((id) => [String(id), id]),
  ).values()];

  return {
    level: user.role === ROLES.TECHNICIAN ? 'self' : 'team',
    employeeId,
    teamIds,
    projectIds,
    directoryIds: [...directory],
  };
}

export function includesId(list, value) {
  const id = idOf(value);
  return (list || []).some((item) => idOf(item) === id);
}

export function canSeeProject(scope, project) {
  if (scope.level === 'company') return true;
  return includesId(scope.projectIds, project?._id || project?.id || project);
}

export function canSeeEmployee(scope, employee) {
  if (scope.level === 'company') return true;
  return includesId(scope.directoryIds, employee?._id || employee?.id || employee);
}
