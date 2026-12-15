import assert from 'node:assert/strict';
import test from 'node:test';
import { ATTENDANCE_STATUSES, ROLES, TRACKING_STATUSES } from '../constants/index.js';
import { locationUpdateSchema, trackingCheckInSchema } from '../schemas/index.js';
import {
  acceptLocationUpdate,
  acceptRecordedAt,
  classifyTracking,
  mayViewEmployeeLocation,
  parseCheckInQr,
} from '../tracking/index.js';

const employeeA = 'a'.repeat(24);
const employeeB = 'b'.repeat(24);

test('location updates cannot name another employee and reject invalid coordinates', () => {
  const now = new Date().toISOString();
  const named = locationUpdateSchema.safeParse({
    latitude: 33.5,
    longitude: -7.6,
    recordedAt: now,
    employeeId: employeeB,
  });
  assert.equal(named.success, false);
  const invalid = locationUpdateSchema.safeParse({
    latitude: 95,
    longitude: -7.6,
    recordedAt: now,
  });
  assert.equal(invalid.success, false);
  const valid = locationUpdateSchema.safeParse({
    latitude: 33.5,
    longitude: -7.6,
    recordedAt: now,
  });
  assert.equal(valid.success, true);
});

test('a location update requires an open shift and is rejected after checkout', () => {
  assert.equal(acceptLocationUpdate(null).ok, false);
  assert.equal(acceptLocationUpdate({
    status: ATTENDANCE_STATUSES.CHECKED_OUT,
    trackingStatus: TRACKING_STATUSES.CHECKED_OUT,
    locationSharingActive: false,
  }).reason, 'NOT_CHECKED_IN');
  assert.equal(acceptLocationUpdate({
    status: ATTENDANCE_STATUSES.CHECKED_IN,
    trackingStatus: TRACKING_STATUSES.ACTIVE,
    locationSharingActive: false,
  }).reason, 'NOT_SHARING');
  const open = {
    status: ATTENDANCE_STATUSES.CHECKED_IN,
    trackingStatus: TRACKING_STATUSES.ACTIVE,
    locationSharingActive: true,
    checkInAt: new Date('2026-12-15T08:00:00Z'),
  };
  assert.equal(acceptLocationUpdate(open).ok, true);
  const after = acceptRecordedAt(open, '2026-12-15T07:00:00Z', Date.parse('2026-12-15T09:00:00Z'));
  assert.equal(after.reason, 'BEFORE_SHIFT');
  const closed = { ...open, checkOutAt: new Date('2026-12-15T12:00:00Z'), status: ATTENDANCE_STATUSES.CHECKED_OUT };
  assert.equal(acceptRecordedAt(closed, '2026-12-15T12:05:00Z', Date.parse('2026-12-15T12:06:00Z')).reason, 'AFTER_CHECKOUT');
});

test('a stale coordinate is not presented as the current position', () => {
  const now = Date.parse('2026-12-15T10:00:00Z');
  const fresh = classifyTracking({
    attendanceStatus: ATTENDANCE_STATUSES.CHECKED_IN,
    trackingStatus: TRACKING_STATUSES.ACTIVE,
    locationSharingActive: true,
    recordedAt: '2026-12-15T09:59:30Z',
    now,
    staleMs: 90_000,
  });
  assert.deepEqual(fresh, { status: TRACKING_STATUSES.ACTIVE, live: true });
  const stale = classifyTracking({
    attendanceStatus: ATTENDANCE_STATUSES.CHECKED_IN,
    trackingStatus: TRACKING_STATUSES.ACTIVE,
    locationSharingActive: true,
    recordedAt: '2026-12-15T09:50:00Z',
    now,
    staleMs: 90_000,
  });
  assert.equal(stale.live, false);
  assert.equal(stale.status, TRACKING_STATUSES.STALE);
  const checkedOut = classifyTracking({
    attendanceStatus: ATTENDANCE_STATUSES.CHECKED_OUT,
    trackingStatus: TRACKING_STATUSES.CHECKED_OUT,
    recordedAt: '2026-12-15T09:59:30Z',
    now,
  });
  assert.equal(checkedOut.live, false);
  assert.equal(checkedOut.status, TRACKING_STATUSES.CHECKED_OUT);
});

test('a site QR only accepts an issued check-in code', () => {
  const code = `OMAR1:${'a'.repeat(32)}`;
  assert.equal(parseCheckInQr(code), code);
  assert.equal(parseCheckInQr('https://example.com/check-in'), null);
  assert.equal(parseCheckInQr('OMAR1:short'), null);
  assert.equal(trackingCheckInSchema.safeParse({
    localDate: '2026-12-15',
    permission: 'granted',
    checkInCode: code,
  }).success, true);
  assert.equal(trackingCheckInSchema.safeParse({
    localDate: '2026-12-15',
    permission: 'granted',
    checkInCode: 'not-a-site-code',
  }).success, false);
});

test('live locations stay inside the viewer role and team scope', () => {
  assert.equal(mayViewEmployeeLocation({
    viewerRole: ROLES.TECHNICIAN,
    viewerEmployeeId: employeeA,
    subjectEmployeeId: employeeB,
    scopeLevel: 'self',
    directoryIds: [employeeA],
  }), false);
  assert.equal(mayViewEmployeeLocation({
    viewerRole: ROLES.TECHNICIAN,
    viewerEmployeeId: employeeA,
    subjectEmployeeId: employeeA,
    scopeLevel: 'self',
    directoryIds: [employeeA],
  }), true);
  assert.equal(mayViewEmployeeLocation({
    viewerRole: ROLES.ADMIN,
    viewerEmployeeId: employeeA,
    subjectEmployeeId: employeeB,
    scopeLevel: 'company',
    directoryIds: null,
  }), true);
  assert.equal(mayViewEmployeeLocation({
    viewerRole: ROLES.TEAM_LEADER,
    viewerEmployeeId: employeeA,
    subjectEmployeeId: employeeB,
    scopeLevel: 'team',
    directoryIds: [employeeA],
  }), false);
});
