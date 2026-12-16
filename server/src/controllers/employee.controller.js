import { asyncHandler } from '../middleware/asyncHandler.js';
import * as employeeService from '../services/employee.service.js';
import { sendSuccess } from '../utils/ApiResponse.js';

export const list = asyncHandler(async (req, res) => {
  const result = await employeeService.listEmployees(req.scope, req.validated.query);
  sendSuccess(res, result.items, { meta: result.meta });
});

export const getOne = asyncHandler(async (req, res) => {
  sendSuccess(res, await employeeService.getEmployee(req.scope, req.validated.params.id));
});

export const create = asyncHandler(async (req, res) => {
  const employee = await employeeService.createEmployee(req.user, req.validated.body);
  sendSuccess(res, employee, { status: 201 });
});

export const update = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployee(req.user, req.scope, req.validated.params.id, req.validated.body);
  sendSuccess(res, employee);
});

export const resetPassword = asyncHandler(async (req, res) => {
  const employee = await employeeService.resetEmployeePassword(
    req.user,
    req.scope,
    req.validated.params.id,
    req.validated.body.password,
  );
  sendSuccess(res, employee);
});

export const remove = asyncHandler(async (req, res) => {
  sendSuccess(res, await employeeService.deleteEmployee(req.user, req.scope, req.validated.params.id));
});

export const updateRole = asyncHandler(async (req, res) => {
  const employee = await employeeService.updateEmployeeRole(
    req.user,
    req.scope,
    req.validated.params.id,
    req.validated.body,
  );
  sendSuccess(res, employee);
});
