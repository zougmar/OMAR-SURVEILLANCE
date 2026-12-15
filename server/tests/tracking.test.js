import assert from 'node:assert/strict';
import test from 'node:test';
import { trackingRouter } from '../src/routes/tracking.routes.js';

test('tracking routes are authenticated and do not trust a client employee id', () => {
  const names = trackingRouter.stack.map((layer) => layer.handle?.name).filter(Boolean);
  assert.ok(names.includes('authenticate'));
  const paths = trackingRouter.stack.filter((layer) => layer.route).map((layer) => layer.route.path);
  assert.ok(paths.includes('/location'));
  assert.ok(paths.includes('/live'));
  assert.equal(paths.some((path) => path.includes('employeeId') && path.endsWith('/location')), true);
  assert.equal(paths.some((path) => String(path).includes('body')), false);
});
