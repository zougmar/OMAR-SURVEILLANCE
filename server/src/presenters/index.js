import { permissionsForRole } from '@omar/shared';
import { idOf } from '../models/common.js';

function point(value) {
  if (value?.lat == null || value?.lng == null) return null;
  return {
    lat: value.lat,
    lng: value.lng,
    accuracy: value.accuracy ?? null,
  };
}

export function profileImagePath(value) {
  if (!value) return null;
  if (String(value).startsWith('/files/')) return value;
  return `/files/${value}`;
}

export function toEmployeePublic(employee) {
  if (!employee) return null;
  return {
    id: idOf(employee),
    employeeCode: employee.employeeCode,
    firstName: employee.firstName,
    lastName: employee.lastName,
    jobTitle: employee.jobTitle,
    profileImage: profileImagePath(employee.profileImage),
  };
}

export function toEmployeeDetail(employee, extras = {}) {
  if (!employee) return null;
  const team = employee.team && typeof employee.team === 'object' && employee.team.name
    ? { id: idOf(employee.team), name: employee.team.name }
    : employee.team
      ? { id: idOf(employee.team) }
      : null;
  return {
    ...toEmployeePublic(employee),
    phone: employee.phone,
    email: employee.email,
    employmentStatus: employee.employmentStatus,
    hireDate: employee.hireDate,
    team,
    role: extras.role ?? employee.role ?? null,
    preferredLanguage: extras.preferredLanguage ?? employee.preferredLanguage ?? null,
  };
}

export function toAuthUser(user, employee = user?.employee) {
  return {
    id: idOf(user),
    email: user.email,
    role: user.role,
    isActive: user.isActive,
    preferredLanguage: user.preferredLanguage,
    lastLogin: user.lastLogin || null,
    permissions: permissionsForRole(user.role),
    employee: employee && employee.firstName ? toEmployeePublic(employee) : employee ? { id: idOf(employee) } : null,
  };
}

export function toTeam(team) {
  return {
    id: idOf(team),
    name: team.name,
    description: team.description || '',
    isActive: team.isActive,
    leader: team.leader?.firstName ? toEmployeePublic(team.leader) : team.leader ? { id: idOf(team.leader) } : null,
    members: (team.members || []).map((member) => (
      member?.firstName ? toEmployeePublic(member) : { id: idOf(member) }
    )),
    createdAt: team.createdAt,
  };
}

export function toProject(project) {
  return {
    id: idOf(project),
    projectCode: project.projectCode,
    title: project.title,
    description: project.description || '',
    client: project.client?.name ? { id: idOf(project.client), name: project.client.name } : null,
    address: project.address?.line || '',
    city: project.address?.city || '',
    coordinates: point(project.coordinates),
    serviceType: project.serviceType,
    assignedTeam: project.assignedTeam?.name
      ? {
        id: idOf(project.assignedTeam),
        name: project.assignedTeam.name,
        leader: project.assignedTeam.leader?.firstName ? toEmployeePublic(project.assignedTeam.leader) : null,
      }
      : null,
    manager: project.manager?.firstName ? toEmployeePublic(project.manager) : null,
    startDate: project.startDate,
    expectedEndDate: project.expectedEndDate,
    status: project.status,
    progress: project.progress ?? 0,
    createdAt: project.createdAt,
    updatedAt: project.updatedAt,
  };
}

function employeeVisible(employee, scope) {
  if (!scope || scope.level === 'company') return true;
  const id = idOf(employee);
  if (id && id === idOf(scope.employeeId)) return true;
  return (scope.directoryIds || []).some((item) => idOf(item) === id);
}

export function toTask(task, scope) {
  return {
    id: idOf(task),
    title: task.title,
    description: task.description || '',
    project: task.project?.title
      ? { id: idOf(task.project), title: task.project.title, projectCode: task.project.projectCode }
      : task.project
        ? { id: idOf(task.project) }
        : null,
    assignedEmployees: (task.assignedEmployees || []).map((employee) => {
      if (!employee?.firstName) return { id: idOf(employee) };
      return employeeVisible(employee, scope) ? toEmployeeDetail(employee) : toEmployeePublic(employee);
    }),
    priority: task.priority,
    status: task.status,
    dueDate: task.dueDate,
    completionNotes: task.completionNotes || '',
    createdAt: task.createdAt,
    updatedAt: task.updatedAt,
  };
}

export function toAttendance(record) {
  if (!record) return null;
  return {
    id: idOf(record),
    localDate: record.localDate,
    status: record.status,
    checkInAt: record.checkInAt,
    checkOutAt: record.checkOutAt || null,
    locationSharingActive: Boolean(record.locationSharingActive),
    trackingStatus: record.trackingStatus || null,
    checkInSite: record.checkInSiteTitle
      ? { id: idOf(record.checkInSite), title: record.checkInSiteTitle, projectCode: record.checkInSiteCode }
      : null,
    checkInLocation: point(record.checkInLocation),
    checkOutLocation: point(record.checkOutLocation),
  };
}

export function toActivity(activity) {
  return {
    id: idOf(activity),
    type: activity.type,
    messageKey: activity.messageKey,
    params: activity.params || {},
    createdAt: activity.createdAt,
  };
}

export function toNotification(notification) {
  return {
    id: idOf(notification),
    type: notification.type,
    titleKey: notification.titleKey,
    bodyKey: notification.bodyKey,
    params: notification.params || {},
    data: notification.data || {},
    readAt: notification.readAt,
    createdAt: notification.createdAt,
  };
}

export function toWorkUpdate(update) {
  return {
    id: idOf(update),
    taskId: update.task ? idOf(update.task) : null,
    projectId: idOf(update.project),
    notes: update.notes || '',
    author: update.employee?.firstName ? toEmployeePublic(update.employee) : null,
    image: update.image?.key
      ? { url: `/files/${update.image.key}`, mimeType: update.image.mimeType, size: update.image.size }
      : null,
    createdAt: update.createdAt,
  };
}

export function toMessage(message) {
  const employee = message.author?.employee;
  return {
    id: idOf(message),
    body: message.body || '',
    createdAt: message.createdAt,
    author: employee?.firstName ? toEmployeePublic(employee) : null,
    image: message.image?.key
      ? { url: `/files/${message.image.key}`, mimeType: message.image.mimeType, size: message.image.size }
      : null,
  };
}

export function toDailyReport(report) {
  if (!report) return null;
  return {
    id: idOf(report),
    localDate: report.localDate,
    summary: report.summary,
    blockers: report.blockers || '',
    createdAt: report.createdAt,
    updatedAt: report.updatedAt,
  };
}
