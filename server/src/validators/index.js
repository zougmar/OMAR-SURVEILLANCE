import { z } from 'zod';
import {
  changePasswordSchema,
  checkInSchema,
  checkOutSchema,
  employeeIdParamSchema,
  locationUpdateSchema,
  trackingCheckInSchema,
  createEmployeeSchema,
  createProjectSchema,
  createTaskSchema,
  createTeamSchema,
  dailyReportSchema,
  forgotPasswordSchema,
  idParamSchema,
  localDateSchema,
  loginSchema,
  paginationQuerySchema,
  refreshSchema,
  requestSchema,
  resetPasswordSchema,
  resetEmployeePasswordSchema,
  updateEmployeeRoleSchema,
  updateEmployeeSchema,
  updatePreferencesSchema,
  messageSchema,
  projectStatusSchema,
  updateProjectSchema,
  updateTaskSchema,
  workUpdateSchema,
} from '@omar/shared';

const dateQuery = z.object({ date: localDateSchema.optional() });
const monthQuery = z.object({ month: z.string().regex(/^\d{4}-(0[1-9]|1[0-2])$/) });
const requiredDateQuery = z.object({ date: localDateSchema });

export const loginRequest = requestSchema({ body: loginSchema });
export const refreshRequest = requestSchema({ body: refreshSchema });
export const forgotRequest = requestSchema({ body: forgotPasswordSchema });
export const resetRequest = requestSchema({ body: resetPasswordSchema });
export const preferencesRequest = requestSchema({ body: updatePreferencesSchema });
export const passwordRequest = requestSchema({ body: changePasswordSchema });
export const listRequest = requestSchema({ query: paginationQuerySchema });
export const idRequest = requestSchema({ params: idParamSchema });
export const dateRequest = requestSchema({ query: dateQuery });
export const monthRequest = requestSchema({ query: monthQuery });
export const calendarDayRequest = requestSchema({ query: requiredDateQuery });
export const createEmployeeRequest = requestSchema({ body: createEmployeeSchema });
export const updateRoleRequest = requestSchema({ params: idParamSchema, body: updateEmployeeRoleSchema });
export const updateEmployeeRequest = requestSchema({ params: idParamSchema, body: updateEmployeeSchema });
export const resetEmployeePasswordRequest = requestSchema({ params: idParamSchema, body: resetEmployeePasswordSchema });
export const createTeamRequest = requestSchema({ body: createTeamSchema });
export const updateTeamRequest = requestSchema({ params: idParamSchema, body: createTeamSchema });
export const createProjectRequest = requestSchema({ body: createProjectSchema });
export const updateProjectRequest = requestSchema({ params: idParamSchema, body: updateProjectSchema });
export const createTaskRequest = requestSchema({ body: createTaskSchema });
export const updateTaskRequest = requestSchema({ params: idParamSchema, body: updateTaskSchema });
export const workUpdateRequest = requestSchema({ params: idParamSchema, body: workUpdateSchema });
export const messageRequest = requestSchema({ params: idParamSchema, body: messageSchema });
export const projectStatusRequest = requestSchema({ params: idParamSchema, body: projectStatusSchema });
export const attendanceRequest = requestSchema({ body: checkInSchema });
export const attendanceOutRequest = requestSchema({ body: checkOutSchema });
export const trackingCheckInRequest = requestSchema({ body: trackingCheckInSchema });
export const trackingCheckOutRequest = requestSchema({ body: checkOutSchema });
export const locationUpdateRequest = requestSchema({ body: locationUpdateSchema });
export const trackingEmployeeRequest = requestSchema({ params: employeeIdParamSchema });
export const trackingHistoryRequest = requestSchema({ params: employeeIdParamSchema, query: paginationQuerySchema });
export const reportRequest = requestSchema({ body: dailyReportSchema });
export const fileRequest = requestSchema({
  params: z.object({
    key: z.string().regex(/^[0-9a-f-]{36}\.(jpg|png|webp)$/i, 'objectId.invalid'),
  }),
});
