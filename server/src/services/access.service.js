import { PERMISSIONS, hasPermission } from '@omar/shared';
import { includesId } from './scope.service.js';

export function canViewTask(user, scope, task) {
  if (scope.level === 'company') return true;
  const assigned = (task.assignedEmployees || []).some((item) => includesId([scope.employeeId], item));
  if (!hasPermission(user.role, PERMISSIONS.ASSIGN_TASKS)) return assigned;
  return includesId(scope.projectIds, task.project?._id || task.project);
}

export function canUpdateTask(user, scope, task) {
  if (!canViewTask(user, scope, task)) return false;
  const projectId = task.project?._id || task.project;
  const managesProject = hasPermission(user.role, PERMISSIONS.MANAGE_PROJECTS)
    || hasPermission(user.role, PERMISSIONS.VALIDATE_TASKS);
  if (scope.level === 'company' && managesProject) return true;
  if (hasPermission(user.role, PERMISSIONS.VALIDATE_TASKS) && includesId(scope.projectIds, projectId)) {
    return true;
  }
  if (hasPermission(user.role, PERMISSIONS.SUBMIT_WORK_UPDATES)) {
    return (task.assignedEmployees || []).some((item) => includesId([scope.employeeId], item));
  }
  return false;
}
