import { ATTENDANCE_STATUSES, LOCATION_POLICY, TRACKING_STATUSES } from '../constants/index.js';
import { PERMISSIONS, hasPermission } from '../permissions/index.js';

export function acceptLocationUpdate(attendance) {
  if (!attendance) return { ok: false, reason: 'NO_ATTENDANCE' };
  if (attendance.status !== ATTENDANCE_STATUSES.CHECKED_IN) return { ok: false, reason: 'NOT_CHECKED_IN' };
  if (attendance.trackingStatus === TRACKING_STATUSES.CHECKED_OUT) return { ok: false, reason: 'CHECKED_OUT' };
  if (attendance.trackingStatus === TRACKING_STATUSES.PERMISSION_DENIED) return { ok: false, reason: 'PERMISSION_DENIED' };
  if (!attendance.locationSharingActive) return { ok: false, reason: 'NOT_SHARING' };
  return { ok: true };
}

export function acceptRecordedAt(attendance, recordedAt, now = Date.now(), policy = LOCATION_POLICY) {
  const time = new Date(recordedAt).getTime();
  if (Number.isNaN(time)) return { ok: false, reason: 'INVALID_TIME' };
  if (time > now + policy.maxFutureSkewMs) return { ok: false, reason: 'FUTURE' };
  const start = new Date(attendance?.checkInAt || 0).getTime();
  if (start && time + 60_000 < start) return { ok: false, reason: 'BEFORE_SHIFT' };
  if (attendance?.checkOutAt && time > new Date(attendance.checkOutAt).getTime()) {
    return { ok: false, reason: 'AFTER_CHECKOUT' };
  }
  return { ok: true, fresh: now - time <= policy.staleMs };
}

export function classifyTracking({
  attendanceStatus,
  trackingStatus,
  locationSharingActive = false,
  recordedAt,
  now = Date.now(),
  staleMs = LOCATION_POLICY.staleMs,
}) {
  if (attendanceStatus === ATTENDANCE_STATUSES.CHECKED_OUT || trackingStatus === TRACKING_STATUSES.CHECKED_OUT) {
    return { status: TRACKING_STATUSES.CHECKED_OUT, live: false };
  }
  if (attendanceStatus !== ATTENDANCE_STATUSES.CHECKED_IN) {
    return { status: TRACKING_STATUSES.INACTIVE, live: false };
  }
  if (trackingStatus === TRACKING_STATUSES.PERMISSION_DENIED) {
    return { status: TRACKING_STATUSES.PERMISSION_DENIED, live: false };
  }
  if (!locationSharingActive || trackingStatus === TRACKING_STATUSES.INACTIVE) {
    return { status: TRACKING_STATUSES.INACTIVE, live: false };
  }
  if (!recordedAt) return { status: TRACKING_STATUSES.UNAVAILABLE, live: false };
  const age = now - new Date(recordedAt).getTime();
  if (!Number.isFinite(age) || age > staleMs) return { status: TRACKING_STATUSES.STALE, live: false };
  return { status: TRACKING_STATUSES.ACTIVE, live: true };
}

export function summarizeTracking(rows, now = Date.now(), staleMs = LOCATION_POLICY.staleMs) {
  const employees = (rows || []).map((row) => {
    const classified = classifyTracking({
      attendanceStatus: row.attendanceStatus,
      trackingStatus: row.trackingStatus,
      locationSharingActive: row.locationSharingActive,
      recordedAt: row.lastLocation?.recordedAt,
      now,
      staleMs,
    });
    return { ...row, displayedStatus: classified.status, live: classified.live };
  });
  const checkedIn = employees.filter((row) => row.attendanceStatus === ATTENDANCE_STATUSES.CHECKED_IN);
  return {
    employees,
    summary: {
      checkedIn: checkedIn.length,
      trackingActive: employees.filter((row) => row.displayedStatus === TRACKING_STATUSES.ACTIVE).length,
      gpsUnavailable: checkedIn.filter((row) => row.displayedStatus === TRACKING_STATUSES.UNAVAILABLE
        || row.displayedStatus === TRACKING_STATUSES.PERMISSION_DENIED
        || row.displayedStatus === TRACKING_STATUSES.INACTIVE).length,
      checkedOut: employees.filter((row) => row.attendanceStatus === ATTENDANCE_STATUSES.CHECKED_OUT).length,
      stale: employees.filter((row) => row.displayedStatus === TRACKING_STATUSES.STALE).length,
    },
  };
}

export function mayViewEmployeeLocation({ viewerRole, viewerEmployeeId, subjectEmployeeId, scopeLevel, directoryIds }) {
  if (viewerEmployeeId && String(viewerEmployeeId) === String(subjectEmployeeId)) return true;
  if (!hasPermission(viewerRole, PERMISSIONS.VIEW_LIVE_TRACKING)) return false;
  if (scopeLevel === 'company') return true;
  return (directoryIds || []).some((id) => String(id) === String(subjectEmployeeId));
}

export function parseCheckInQr(value) {
  const text = String(value || '').trim();
  if (!/^OMAR1:[A-Za-z0-9_-]{32,80}$/.test(text)) return null;
  return text;
}

export function mayViewEmployeePhone(role) {
  return hasPermission(role, PERMISSIONS.MANAGE_EMPLOYEES) || hasPermission(role, PERMISSIONS.MANAGE_ATTENDANCE);
}
