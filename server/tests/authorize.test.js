import assert from 'node:assert/strict';
import test from 'node:test';
import { ERROR_CODES, PERMISSIONS, ROLES } from '@omar/shared';
import { authorize } from '../src/middleware/authorize.js';

function run(role, permission) {
  return new Promise((resolve) => {
    const req = role ? { user: { role } } : {};
    authorize(permission)(req, {}, (error) => resolve(error));
  });
}

test('authorization middleware blocks technicians from employee administration', async () => {
  const error = await run(ROLES.TECHNICIAN, PERMISSIONS.MANAGE_EMPLOYEES);
  assert.equal(error.statusCode, 403);
  assert.equal(error.code, ERROR_CODES.FORBIDDEN);
});

test('authorization middleware allows the owner to manage administrators', async () => {
  const error = await run(ROLES.OWNER, PERMISSIONS.MANAGE_ADMINS);
  assert.equal(error, undefined);
});

test('authorization middleware blocks administrators from managing administrators', async () => {
  const error = await run(ROLES.ADMIN, PERMISSIONS.MANAGE_ADMINS);
  assert.equal(error.statusCode, 403);
});

test('authorization middleware requires an authenticated user', async () => {
  const error = await run(null, PERMISSIONS.VIEW_DASHBOARD);
  assert.equal(error.statusCode, 401);
  assert.equal(error.code, ERROR_CODES.UNAUTHORIZED);
});
