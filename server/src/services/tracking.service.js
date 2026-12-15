import {
  ACTIVE_PROJECT_STATUSES,
  ATTENDANCE_STATUSES,
  EMPLOYMENT_STATUSES,
  ERROR_CODES,
  LOCATION_POLICY,
  ROLES,
  SOCKET_EVENTS,
  TRACKING_STATUSES,
  acceptLocationUpdate,
  acceptRecordedAt,
  classifyTracking,
  isNearLocalToday,
  parseCheckInQr,
  mayViewEmployeeLocation,
  mayViewEmployeePhone,
  summarizeTracking,
} from '@omar/shared';
import { env } from '../config/env.js';
import { profileImagePath } from '../presenters/index.js';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { EmployeeLocation } from '../models/EmployeeLocation.js';
import { Project } from '../models/Project.js';
import { User } from '../models/User.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage } from '../utils/pagination.js';
import { serverLocalDate } from '../utils/tokens.js';
import * as attendanceService from './attendance.service.js';
import { notifyUser } from './notification.service.js';
import { canSeeEmployee, resolveScope } from './scope.service.js';
import { emitTracking } from './trackingAudience.js';

let lastPruneAt = 0;

function locationPolicy() {
  return {
    ...LOCATION_POLICY,
    intervalMs: env.location.intervalMs,
    staleMs: env.location.staleMs,
    retentionDays: env.location.retentionDays,
    minDistanceMeters: env.location.minDistanceMeters,
  };
}

async function requireEmployee(scope) {
  if (!scope.employeeId) throw new ApiError(404, 'Employee profile not found', ERROR_CODES.NOT_FOUND);
  const employee = await Employee.findById(scope.employeeId).select('firstName lastName team');
  if (!employee) throw new ApiError(404, 'Employee profile not found', ERROR_CODES.NOT_FOUND);
  return employee;
}

function assertDate(localDate) {
  if (!isNearLocalToday(localDate)) {
    throw new ApiError(400, 'Attendance date is outside the allowed window', ERROR_CODES.VALIDATION_ERROR);
  }
}

function assertCanView(user, scope, employeeId) {
  const allowed = mayViewEmployeeLocation({
    viewerRole: user.role,
    viewerEmployeeId: scope.employeeId,
    subjectEmployeeId: employeeId,
    scopeLevel: scope.level,
    directoryIds: scope.directoryIds,
  });
  if (!allowed) throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
}

function pointDto(point) {
  if (!point) return null;
  return {
    latitude: point.latitude,
    longitude: point.longitude,
    accuracy: point.accuracy ?? null,
    speed: point.speed ?? null,
    heading: point.heading ?? null,
    recordedAt: point.recordedAt,
    receivedAt: point.receivedAt || null,
    source: point.source || null,
  };
}

async function pruneHistory(days) {
  const now = Date.now();
  if (now - lastPruneAt < 10 * 60 * 1000) return;
  lastPruneAt = now;
  const cutoff = new Date(now - days * 24 * 60 * 60 * 1000);
  await EmployeeLocation.deleteMany({ recordedAt: { $lt: cutoff } });
}

async function assignedProject(teamId) {
  if (!teamId) return null;
  return Project.findOne({
    assignedTeam: teamId,
    status: { $in: ACTIVE_PROJECT_STATUSES },
  }).sort({ updatedAt: -1 }).select('title projectCode assignedTeam');
}

async function notifyGpsUnavailable(actor, employee) {
  const recipients = await User.find({
    isActive: true,
    role: { $in: [ROLES.OWNER, ROLES.ADMIN, ROLES.MANAGER, ROLES.TEAM_LEADER] },
  }).select('_id role employee');
  const name = `${employee.firstName} ${employee.lastName}`.trim();
  for (const recipient of recipients) {
    if (String(recipient._id) === String(actor._id)) continue;
    const leadership = recipient.role === ROLES.OWNER || recipient.role === ROLES.ADMIN;
    if (!leadership) {
      const watcherScope = await resolveScope(recipient);
      if (!canSeeEmployee(watcherScope, employee._id)) continue;
    }
    await notifyUser({
      recipientId: recipient._id,
      type: 'tracking.permission_denied',
      titleKey: 'notifications.gpsUnavailableTitle',
      bodyKey: 'notifications.gpsUnavailableBody',
      params: { name },
      data: { employeeId: String(employee._id) },
    });
  }
}

async function findSite(code) {
  const payload = parseCheckInQr(code);
  if (!payload) throw new ApiError(400, 'Invalid check-in code', ERROR_CODES.VALIDATION_ERROR);
  const project = await Project.findOne({ checkInToken: payload.slice('OMAR1:'.length) })
    .select('title projectCode');
  if (!project) throw new ApiError(400, 'Invalid check-in code', ERROR_CODES.VALIDATION_ERROR);
  return project;
}

async function saveFix(employee, attendance, body, fresh) {
  const project = attendance.checkInSite
    ? { _id: attendance.checkInSite }
    : await assignedProject(employee.team);
  const point = await EmployeeLocation.create({
    employee: employee._id,
    attendance: attendance._id,
    project: project?._id || null,
    latitude: body.latitude ?? body.location?.lat,
    longitude: body.longitude ?? body.location?.lng,
    accuracy: body.accuracy ?? body.location?.accuracy ?? null,
    speed: body.speed ?? null,
    heading: body.heading ?? null,
    recordedAt: new Date(body.recordedAt || Date.now()),
    receivedAt: new Date(),
    source: body.source || 'foreground',
  });
  await pruneHistory(locationPolicy().retentionDays);
  attendance.trackingStatus = fresh ? TRACKING_STATUSES.ACTIVE : TRACKING_STATUSES.STALE;
  attendance.locationSharingActive = true;
  await attendance.save();
  const classified = classifyTracking({
    attendanceStatus: attendance.status,
    trackingStatus: attendance.trackingStatus,
    locationSharingActive: true,
    recordedAt: point.recordedAt,
    staleMs: locationPolicy().staleMs,
  });
  await emitTracking(SOCKET_EVENTS.LOCATION_UPDATE, employee, {
    employeeId: String(employee._id),
    latitude: point.latitude,
    longitude: point.longitude,
    accuracy: point.accuracy,
    recordedAt: point.recordedAt,
    trackingStatus: classified.status,
    live: classified.live,
  }, null);
  return point;
}

export async function startShift(user, scope, body) {
  assertDate(body.localDate);
  const site = body.checkInCode ? await findSite(body.checkInCode) : null;
  const employee = await requireEmployee(scope);
  try {
    await attendanceService.checkIn(user, scope, {
      localDate: body.localDate,
      location: body.permission === 'denied' ? null : body.location,
    });
  } catch (error) {
    if (error.statusCode !== 409) throw error;
  }
  const record = await Attendance.findOne({ employee: employee._id, localDate: body.localDate });
  if (!record || record.status !== ATTENDANCE_STATUSES.CHECKED_IN) {
    throw new ApiError(409, 'Check in is closed for this date', ERROR_CODES.CONFLICT);
  }
  const sharing = body.permission !== 'denied';
  record.locationSharingActive = sharing;
  record.trackingStatus = body.permission === 'denied'
    ? TRACKING_STATUSES.PERMISSION_DENIED
    : TRACKING_STATUSES.UNAVAILABLE;
  if (body.permission !== 'denied' && body.location && !record.checkInLocation) {
    record.checkInLocation = body.location;
  }
  if (site) {
    record.checkInSite = site._id;
    record.checkInSiteTitle = site.title;
    record.checkInSiteCode = site.projectCode;
  }
  await record.save();
  if (sharing && body.location) {
    await saveFix(employee, record, {
      latitude: body.location.lat,
      longitude: body.location.lng,
      accuracy: body.location.accuracy,
      recordedAt: new Date(),
      source: 'foreground',
    }, true);
  }
  const event = sharing ? SOCKET_EVENTS.TRACKING_STARTED : SOCKET_EVENTS.TRACKING_STOPPED;
  await emitTracking(event, employee, {
    employeeId: String(employee._id),
    trackingStatus: record.trackingStatus,
    attendanceStatus: record.status,
    locationSharingActive: record.locationSharingActive,
    live: Boolean(sharing && body.location),
    latitude: sharing ? body.location?.lat : undefined,
    longitude: sharing ? body.location?.lng : undefined,
    recordedAt: sharing && body.location ? record.checkInAt : undefined,
  }, user._id);
  if (!sharing) await notifyGpsUnavailable(user, employee);
  return ownStatus(user, scope, body.localDate);
}

export async function endShift(user, scope, body) {
  const attendance = await attendanceService.checkOut(user, scope, body);
  return { ...attendance, sharing: false, live: false, displayedStatus: TRACKING_STATUSES.CHECKED_OUT };
}

export async function recordLocation(user, scope, body) {
  const employee = await requireEmployee(scope);
  const record = await Attendance.findOne({
    employee: employee._id,
    status: ATTENDANCE_STATUSES.CHECKED_IN,
  }).sort({ checkInAt: -1 });
  const gate = acceptLocationUpdate(record);
  if (!gate.ok || !isNearLocalToday(record.localDate)) {
    throw new ApiError(409, 'Location is not being shared for this shift', ERROR_CODES.CONFLICT);
  }
  const timing = acceptRecordedAt(record, body.recordedAt, Date.now(), locationPolicy());
  if (!timing.ok) throw new ApiError(400, 'Location time is outside the open shift', ERROR_CODES.VALIDATION_ERROR);
  const point = await saveFix(employee, record, body, timing.fresh);
  return {
    accepted: true,
    live: timing.fresh,
    trackingStatus: timing.fresh ? TRACKING_STATUSES.ACTIVE : TRACKING_STATUSES.STALE,
    recordedAt: point.recordedAt,
  };
}

function employeeRow(employee, attendance, latest, includePhone, project) {
  const team = employee.team && employee.team.name
    ? {
      id: String(employee.team._id),
      name: employee.team.name,
      leader: employee.team.leader?.firstName
        ? `${employee.team.leader.firstName} ${employee.team.leader.lastName}`.trim()
        : null,
    }
    : null;
  return {
    id: String(employee._id),
    name: `${employee.firstName} ${employee.lastName}`.trim(),
    employeeCode: employee.employeeCode,
    jobTitle: employee.jobTitle,
    profileImage: profileImagePath(employee.profileImage),
    phone: includePhone ? employee.phone : null,
    phoneVisible: includePhone,
    team,
    project: project
      ? { id: String(project._id), title: project.title, projectCode: project.projectCode }
      : null,
    attendanceStatus: attendance?.status || null,
    checkInAt: attendance?.checkInAt || null,
    checkOutAt: attendance?.checkOutAt || null,
    trackingStatus: attendance?.trackingStatus || TRACKING_STATUSES.INACTIVE,
    locationSharingActive: Boolean(attendance?.locationSharingActive),
    checkInSite: attendance?.checkInSiteTitle
      ? { title: attendance.checkInSiteTitle, projectCode: attendance.checkInSiteCode }
      : null,
    lastLocation: pointDto(latest),
  };
}

async function rowsFor(user, scope, localDate, employeeFilter) {
  const employees = await Employee.find(employeeFilter)
    .populate({ path: 'team', select: 'name leader', populate: { path: 'leader', select: 'firstName lastName' } })
    .sort({ firstName: 1, lastName: 1 });
  const ids = employees.map((employee) => employee._id);
  const teamIds = employees.map((employee) => employee.team?._id).filter(Boolean);
  const [attendance, projects, latest] = await Promise.all([
    ids.length ? Attendance.find({ employee: { $in: ids }, localDate }) : [],
    teamIds.length
      ? Project.find({ assignedTeam: { $in: teamIds }, status: { $in: ACTIVE_PROJECT_STATUSES } })
        .select('title projectCode assignedTeam')
        .sort({ updatedAt: -1 })
      : [],
    ids.length
      ? EmployeeLocation.aggregate([
        { $match: { employee: { $in: ids } } },
        { $sort: { recordedAt: -1 } },
        { $group: { _id: '$employee', doc: { $first: '$$ROOT' } } },
      ])
      : [],
  ]);
  const attendanceByEmployee = new Map(attendance.map((record) => [String(record.employee), record]));
  const projectByTeam = new Map();
  for (const project of projects) {
    const key = String(project.assignedTeam);
    if (!projectByTeam.has(key)) projectByTeam.set(key, project);
  }
  const latestByEmployee = new Map(latest.map((row) => [String(row._id), row.doc]));
  const includePhone = mayViewEmployeePhone(user.role);
  return employees.map((employee) => {
    const teamId = employee.team?._id ? String(employee.team._id) : null;
    return employeeRow(
      employee,
      attendanceByEmployee.get(String(employee._id)),
      latestByEmployee.get(String(employee._id)),
      includePhone,
      teamId ? projectByTeam.get(teamId) : null,
    );
  });
}

export async function liveBoard(user, scope, localDate = serverLocalDate()) {
  const filter = { employmentStatus: EMPLOYMENT_STATUSES.ACTIVE };
  if (scope.level !== 'company') filter._id = { $in: scope.directoryIds };
  const rows = await rowsFor(user, scope, localDate, filter);
  const view = summarizeTracking(rows, Date.now(), locationPolicy().staleMs);
  return { date: localDate, scope: scope.level, policy: locationPolicy(), ...view };
}

export async function ownStatus(user, scope, localDate = serverLocalDate()) {
  if (!scope.employeeId) {
    return { attendanceStatus: null, displayedStatus: TRACKING_STATUSES.INACTIVE, live: false, sharing: false, lastLocation: null, policy: locationPolicy() };
  }
  const rows = await rowsFor(user, scope, localDate, { _id: scope.employeeId });
  const view = summarizeTracking(rows, Date.now(), locationPolicy().staleMs);
  const row = view.employees[0] || null;
  return {
    attendance: row ? {
      status: row.attendanceStatus,
      checkInAt: row.checkInAt,
      checkOutAt: row.checkOutAt,
      site: row.checkInSite,
    } : null,
    attendanceStatus: row?.attendanceStatus || null,
    displayedStatus: row?.displayedStatus || TRACKING_STATUSES.INACTIVE,
    trackingStatus: row?.trackingStatus || TRACKING_STATUSES.INACTIVE,
    live: Boolean(row?.live),
    sharing: Boolean(row?.locationSharingActive) && row?.attendanceStatus === ATTENDANCE_STATUSES.CHECKED_IN,
    lastLocation: row?.lastLocation || null,
    policy: locationPolicy(),
  };
}

export async function latestForEmployee(user, scope, employeeId, localDate = serverLocalDate()) {
  assertCanView(user, scope, employeeId);
  const rows = await rowsFor(user, scope, localDate, { _id: employeeId, employmentStatus: EMPLOYMENT_STATUSES.ACTIVE });
  if (!rows.length) throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  return summarizeTracking(rows, Date.now(), locationPolicy().staleMs).employees[0];
}

export async function historyForEmployee(user, scope, employeeId, query) {
  assertCanView(user, scope, employeeId);
  const exists = await Employee.exists({ _id: employeeId });
  if (!exists) throw new ApiError(404, 'Employee not found', ERROR_CODES.NOT_FOUND);
  const page = getPage(query);
  const filter = { employee: employeeId };
  const [items, total] = await Promise.all([
    EmployeeLocation.find(filter).sort({ recordedAt: -1 }).skip(page.skip).limit(page.limit),
    EmployeeLocation.countDocuments(filter),
  ]);
  return {
    items: items.map((item) => ({ ...pointDto(item), id: String(item._id), current: false })),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}
