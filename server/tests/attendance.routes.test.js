import assert from 'node:assert/strict';
import test from 'node:test';
import { attendanceRouter } from '../src/routes/attendance.routes.js';

test('attendance routes only expose explicit shift check-in and check-out', () => {
  const paths = attendanceRouter.stack
    .filter((layer) => layer.route)
    .map((layer) => layer.route.path);
  assert.deepEqual(paths.sort(), ['/check-in', '/check-out', '/me', '/today']);
  assert.equal(paths.some((path) => /track|ping|background|watch/.test(path)), false);
});
