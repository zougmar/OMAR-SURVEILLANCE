import { ATTENDANCE_STATUSES, ERROR_CODES, SOCKET_EVENTS, TRACKING_STATUSES, isNearLocalToday } from '@omar/shared';
import { Attendance } from '../models/Attendance.js';
import { Employee } from '../models/Employee.js';
import { Team } from '../models/Team.js';
import { User } from '../models/User.js';
import { toAttendance } from '../presenters/index.js';
import { publish } from '../sockets/emitter.js';
import { ApiError } from '../utils/ApiError.js';
import { pageMeta } from '../utils/ApiResponse.js';
import { getPage } from '../utils/pagination.js';
import { recordActivity } from './activity.service.js';
import { emitTracking } from './trackingAudience.js';

async function requireEmployee(scope) {
  if (!scope.employeeId) {
    throw new ApiError(404, 'Employee profile not found', ERROR_CODES.NOT_FOUND);
  }
  const employee = await Employee.findById(scope.employeeId).select('firstName lastName team');
  if (!employee) throw new ApiError(404, 'Employee profile not found', ERROR_CODES.NOT_FOUND);
  return employee;
}

function assertDate(localDate) {
  if (!isNearLocalToday(localDate)) {
    throw new ApiError(400, 'Attendance date is outside the allowed window', ERROR_CODES.VALIDATION_ERROR);
  }
}

async function publishAttendance(user, employee, record) {
  const leaderIds = [];
  if (employee.team) {
    const team = await Team.findById(employee.team).select('leader');
    if (team?.leader) {
      const leader = await User.findOne({ employee: team.leader, isActive: true }).select('_id');
      if (leader && String(leader._id) !== String(user._id)) leaderIds.push(String(leader._id));
    }
  }
  const payload = {
    employeeId: String(employee._id),
    localDate: record.localDate,
    status: record.status,
    attendanceStatus: record.status,
    trackingStatus: record.trackingStatus || TRACKING_STATUSES.INACTIVE,
    locationSharingActive: record.locationSharingActive,
    live: false,
  };
  publish(SOCKET_EVENTS.ATTENDANCE_UPDATED, payload, { userId: String(user._id), userIds: leaderIds });
  emitTracking(SOCKET_EVENTS.EMPLOYEE_ATTENDANCE_UPDATED, employee, payload, user._id);
  if (record.status === ATTENDANCE_STATUSES.CHECKED_OUT) {
    emitTracking(SOCKET_EVENTS.TRACKING_STOPPED, employee, payload, user._id);
  }
}

export async function checkIn(user, scope, { localDate, location }) {
  assertDate(localDate);
  const employee = await requireEmployee(scope);
  const existing = await Attendance.findOne({ employee: employee._id, localDate });
  if (existing) {
    throw new ApiError(409, 'Attendance already recorded for this date', ERROR_CODES.CONFLICT);
  }
  const record = await Attendance.create({
    employee: employee._id,
    localDate,
    checkInAt: new Date(),
    checkInLocation: location || undefined,
    status: ATTENDANCE_STATUSES.CHECKED_IN,
    locationSharingActive: Boolean(location),
    trackingStatus: TRACKING_STATUSES.INACTIVE,
  });
  await recordActivity({
    type: 'attendance.check_in',
    actorId: user._id,
    messageKey: 'activity.attendance.check_in',
    params: { name: `${employee.firstName} ${employee.lastName}`.trim() },
  });
  await publishAttendance(user, employee, record);
  return toAttendance(record);
}

export async function checkOut(user, scope, { localDate, location }) {
  assertDate(localDate);
  const employee = await requireEmployee(scope);
  const record = await Attendance.findOne({ employee: employee._id, localDate });
  if (!record || record.status !== ATTENDANCE_STATUSES.CHECKED_IN) {
    throw new ApiError(409, 'Check in before checking out', ERROR_CODES.CONFLICT);
  }
  record.checkOutAt = new Date();
  record.checkOutLocation = location || undefined;
  record.status = ATTENDANCE_STATUSES.CHECKED_OUT;
  record.locationSharingActive = false;
  record.trackingStatus = TRACKING_STATUSES.CHECKED_OUT;
  await record.save();
  await recordActivity({
    type: 'attendance.check_out',
    actorId: user._id,
    messageKey: 'activity.attendance.check_out',
    params: { name: `${employee.firstName} ${employee.lastName}`.trim() },
  });
  await publishAttendance(user, employee, record);
  return toAttendance(record);
}

export async function todaysAttendance(scope, localDate) {
  if (!scope.employeeId) return null;
  const record = await Attendance.findOne({ employee: scope.employeeId, localDate });
  return toAttendance(record);
}

export async function attendanceHistory(scope, query) {
  const page = getPage(query);
  if (!scope.employeeId) {
    return { items: [], meta: pageMeta({ page: page.page, limit: page.limit, total: 0 }) };
  }
  const filter = { employee: scope.employeeId };
  const [items, total] = await Promise.all([
    Attendance.find(filter).sort({ localDate: -1 }).skip(page.skip).limit(page.limit),
    Attendance.countDocuments(filter),
  ]);
  return {
    items: items.map(toAttendance),
    meta: pageMeta({ page: page.page, limit: page.limit, total }),
  };
}
