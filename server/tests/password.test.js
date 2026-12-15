import assert from 'node:assert/strict';
import test from 'node:test';
import { toAuthUser } from '../src/presenters/index.js';
import { hashPassword, verifyPassword } from '../src/services/password.service.js';

test('password hashing uses bcrypt and does not keep the plain password', async () => {
  const plain = 'longpassword1';
  const hash = await hashPassword(plain);
  assert.notEqual(hash, plain);
  assert.match(hash, /^\$2[aby]\$/);
  assert.equal(await verifyPassword(plain, hash), true);
  assert.equal(await verifyPassword('otherpassword1', hash), false);
  assert.equal(await verifyPassword(plain, ''), false);
});

test('auth responses omit password hashes and reset tokens', () => {
  const user = toAuthUser({
    _id: 'user-1',
    email: 'owner@example.com',
    role: 'OWNER',
    isActive: true,
    preferredLanguage: 'fr',
    passwordHash: 'hidden-hash',
    passwordResetTokenHash: 'hidden-reset',
  }, {
    _id: 'employee-1',
    firstName: 'Omar',
    lastName: 'Alaoui',
    employeeCode: 'EMP-0001',
    jobTitle: 'Owner',
  });
  const serialized = JSON.stringify(user);
  assert.equal(Object.hasOwn(user, 'passwordHash'), false);
  assert.equal(serialized.includes('hidden-hash'), false);
  assert.equal(serialized.includes('hidden-reset'), false);
  assert.equal(user.employee.firstName, 'Omar');
});
