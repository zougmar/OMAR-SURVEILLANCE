import { PERMISSIONS } from '@omar/shared';
import { Router } from 'express';
import { create, getOne, list, remove, resetPassword, update, updateRole } from '../controllers/employee.controller.js';
import { authenticate } from '../middleware/authenticate.js';
import { authorize } from '../middleware/authorize.js';
import { attachScope } from '../middleware/scope.js';
import { validate } from '../middleware/validate.js';
import { createEmployeeRequest, idRequest, listRequest, resetEmployeePasswordRequest, updateEmployeeRequest, updateRoleRequest } from '../validators/index.js';

export const employeeRouter = Router();
employeeRouter.use(authenticate, attachScope);
employeeRouter.get(
  '/',
  authorize(PERMISSIONS.VIEW_EMPLOYEE_DIRECTORY, PERMISSIONS.VIEW_TEAMS, PERMISSIONS.VIEW_OWN_PROFILE),
  validate(listRequest),
  list,
);
employeeRouter.post('/', authorize(PERMISSIONS.MANAGE_EMPLOYEES), validate(createEmployeeRequest), create);
employeeRouter.patch('/:id/role', authorize(PERMISSIONS.MANAGE_ADMINS), validate(updateRoleRequest), updateRole);
employeeRouter.patch('/:id/password', authorize(PERMISSIONS.MANAGE_EMPLOYEES), validate(resetEmployeePasswordRequest), resetPassword);
employeeRouter.patch('/:id', authorize(PERMISSIONS.MANAGE_EMPLOYEES), validate(updateEmployeeRequest), update);
employeeRouter.delete('/:id', authorize(PERMISSIONS.MANAGE_EMPLOYEES), validate(idRequest), remove);
employeeRouter.get(
  '/:id',
  authorize(PERMISSIONS.VIEW_EMPLOYEE_DIRECTORY, PERMISSIONS.VIEW_TEAMS, PERMISSIONS.VIEW_OWN_PROFILE),
  validate(idRequest),
  getOne,
);
