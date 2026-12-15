import assert from 'node:assert/strict';
import test from 'node:test';
import request from 'supertest';
import { createApp } from '../src/app.js';

test('POST /auth/login rejects an invalid payload before any credential check', async () => {
  const response = await request(createApp())
    .post('/api/v1/auth/login')
    .send({ email: 'not-an-email', password: '' });

  assert.equal(response.status, 400);
  assert.equal(response.body.success, false);
  assert.equal(response.body.code, 'VALIDATION_ERROR');
  const paths = response.body.errors.map((issue) => issue.path);
  assert.ok(paths.includes('email'));
  assert.ok(paths.includes('password'));
});

test('POST /auth/forgot-password rejects a missing email', async () => {
  const response = await request(createApp()).post('/api/v1/auth/forgot-password').send({});
  assert.equal(response.status, 400);
  assert.equal(response.body.code, 'VALIDATION_ERROR');
});
