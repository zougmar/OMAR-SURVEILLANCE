import assert from 'node:assert/strict';
import test from 'node:test';
import jwt from 'jsonwebtoken';
import { ERROR_CODES } from '@omar/shared';
import { createAuthenticate } from '../src/middleware/authenticate.js';

function sign(sub = 'user-1', extra = {}) {
  return jwt.sign({ sub, typ: 'access', ...extra }, process.env.JWT_ACCESS_SECRET, {
    expiresIn: '5m',
    issuer: 'omar-surveillance',
    audience: 'omar-clients',
  });
}

function userQuery(result) {
  const query = Promise.resolve(result);
  query.populate = () => query;
  return query;
}

function requestWith(token) {
  return {
    get(name) {
      if (name === 'authorization' && token) return `Bearer ${token}`;
      return undefined;
    },
  };
}

const activeUser = {
  _id: 'user-1',
  email: 'tech@example.com',
  role: 'TECHNICIAN',
  isActive: true,
  preferredLanguage: 'fr',
  passwordHash: 'should-not-leak',
  employee: {
    _id: 'employee-1',
    firstName: 'Sara',
    lastName: 'Bennani',
    employeeCode: 'EMP-0002',
    jobTitle: 'Technicienne',
    profileImage: null,
  },
};

test('authentication middleware rejects a missing token', async () => {
  const middleware = createAuthenticate({ UserModel: { findById: () => userQuery(activeUser) } });
  const error = await run(middleware, requestWith(''));
  assert.equal(error.statusCode, 401);
  assert.equal(error.code, ERROR_CODES.UNAUTHORIZED);
});

test('authentication middleware rejects an invalid token', async () => {
  const middleware = createAuthenticate({ UserModel: { findById: () => userQuery(activeUser) } });
  const error = await run(middleware, requestWith('not-a-jwt'));
  assert.equal(error.statusCode, 401);
  assert.equal(error.code, ERROR_CODES.INVALID_TOKEN);
});

test('authentication middleware rejects a disabled account', async () => {
  const middleware = createAuthenticate({
    UserModel: { findById: () => userQuery({ ...activeUser, isActive: false }) },
  });
  const error = await run(middleware, requestWith(sign()));
  assert.equal(error.statusCode, 403);
  assert.equal(error.code, ERROR_CODES.ACCOUNT_INACTIVE);
});

test('authentication middleware loads the user from the token subject', async () => {
  const middleware = createAuthenticate({ UserModel: { findById: () => userQuery(activeUser) } });
  const req = requestWith(sign());
  const error = await run(middleware, req);
  assert.equal(error, undefined);
  assert.equal(req.user.role, 'TECHNICIAN');
  assert.equal(req.authUser.email, 'tech@example.com');
  assert.equal(req.authUser.passwordHash, undefined);
  assert.equal(JSON.stringify(req.authUser).includes('should-not-leak'), false);
});

function run(middleware, req) {
  return new Promise((resolve) => {
    middleware(req, {}, (error) => resolve(error));
  });
}
