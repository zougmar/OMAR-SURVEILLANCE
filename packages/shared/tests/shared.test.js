import assert from 'node:assert/strict';
import test from 'node:test';
import {
  API_ROUTES,
  PERMISSIONS,
  ROLES,
  canAssignRole,
  catalogKeyPaths,
  catalogs,
  hasPermission,
  isNearLocalToday,
  loginSchema,
  passwordSchema,
  translate,
} from '../index.js';

test('locale catalogs expose the same keys', () => {
  const french = catalogKeyPaths(catalogs.fr).sort();
  assert.deepEqual(catalogKeyPaths(catalogs.en).sort(), french);
  assert.deepEqual(catalogKeyPaths(catalogs.ar).sort(), french);
});

test('translate falls back to French and interpolates', () => {
  assert.equal(translate('en', 'app.name'), 'OMAR SURVEILLANCE');
  assert.equal(translate('en', 'common.page', { page: 2, total: 4 }), 'Page 2 of 4');
  assert.equal(translate('de', 'nav.dashboard'), 'Tableau de bord');
  assert.equal(translate('en', 'missing.key'), 'missing.key');
});

test('login schema rejects an invalid email and a missing password', () => {
  const result = loginSchema.safeParse({ email: 'not-an-email', password: '' });
  assert.equal(result.success, false);
  const paths = result.error.issues.map((issue) => issue.path.join('.'));
  assert.ok(paths.includes('email'));
  assert.ok(paths.includes('password'));
});

test('password schema requires a letter and a number', () => {
  assert.equal(passwordSchema.safeParse('short1').success, false);
  assert.equal(passwordSchema.safeParse('longpassword').success, false);
  assert.equal(passwordSchema.safeParse('longpassword1').success, true);
});

test('role permissions keep private administration with the owner', () => {
  assert.equal(hasPermission(ROLES.OWNER, PERMISSIONS.MANAGE_ADMINS), true);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_ADMINS), false);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.MANAGE_EMPLOYEES), true);
  assert.equal(hasPermission(ROLES.TECHNICIAN, PERMISSIONS.MANAGE_EMPLOYEES), false);
  assert.equal(hasPermission(ROLES.TECHNICIAN, PERMISSIONS.CHECK_IN_OUT), true);
  assert.equal(hasPermission(ROLES.TECHNICIAN, PERMISSIONS.VIEW_ALL_PROJECTS), false);
  assert.equal(canAssignRole(ROLES.ADMIN, ROLES.OWNER), false);
  assert.equal(canAssignRole(ROLES.ADMIN, ROLES.TECHNICIAN), true);
  assert.equal(canAssignRole(ROLES.OWNER, ROLES.ADMIN), true);
});

test('attendance stays free of a secret ping while shift tracking is explicit', () => {
  const attendance = JSON.stringify(API_ROUTES.attendance);
  assert.equal(attendance.includes('ping'), false);
  assert.equal(attendance.includes('background'), false);
  assert.equal(API_ROUTES.tracking.location, '/tracking/location');
  assert.equal(hasPermission(ROLES.TECHNICIAN, PERMISSIONS.VIEW_LIVE_TRACKING), false);
  assert.equal(hasPermission(ROLES.ADMIN, PERMISSIONS.VIEW_LIVE_TRACKING), true);
  assert.equal(hasPermission(ROLES.TEAM_LEADER, PERMISSIONS.VIEW_LIVE_TRACKING), true);
  assert.equal(hasPermission(ROLES.MANAGER, PERMISSIONS.VIEW_LIVE_TRACKING), true);
});

test('local attendance dates must be today or one day away', () => {
  const now = new Date();
  const iso = (date) => {
    const year = date.getFullYear();
    const month = String(date.getMonth() + 1).padStart(2, '0');
    const day = String(date.getDate()).padStart(2, '0');
    return `${year}-${month}-${day}`;
  };
  const later = new Date(now);
  later.setDate(later.getDate() + 10);
  assert.equal(isNearLocalToday(iso(now), now), true);
  assert.equal(isNearLocalToday(iso(later), now), false);
  assert.equal(isNearLocalToday('15-12-2026', now), false);
});
