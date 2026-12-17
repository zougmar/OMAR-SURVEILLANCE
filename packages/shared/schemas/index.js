import { z } from 'zod';
import {
  EMPLOYMENT_STATUSES,
  LANGUAGE_VALUES,
  LOCATION_SOURCES,
  PROJECT_STATUSES,
  ROLE_VALUES,
  SERVICE_TYPES,
  TASK_PRIORITIES,
  TASK_STATUSES,
} from '../constants/index.js';

export const objectIdSchema = z.string().regex(/^[a-f\d]{24}$/i, 'objectId.invalid');

export const emailSchema = z.string().trim().toLowerCase().email('email.invalid').max(254, 'email.invalid');

export const passwordSchema = z
  .string()
  .min(8, 'password.weak')
  .max(128, 'password.weak')
  .regex(/[A-Za-z]/, 'password.weak')
  .regex(/[0-9]/, 'password.weak');

export const phoneSchema = z.string().trim().regex(/^[0-9+().\-\s]{6,30}$/, 'phone.invalid');

export const localDateSchema = z.string().regex(/^\d{4}-\d{2}-\d{2}$/, 'date.invalid');

export const coordinatesSchema = z
  .object({
    lat: z.number().gte(-90).lte(90),
    lng: z.number().gte(-180).lte(180),
    accuracy: z.number().nonnegative().max(100000).optional(),
  })
  .strict();

export const paginationQuerySchema = z.object({
  page: z.coerce.number().int().positive().optional(),
  limit: z.coerce.number().int().positive().max(100).optional(),
  q: z.string().trim().max(100).optional(),
  date: localDateSchema.optional(),
});

export const loginSchema = z
  .object({
    email: emailSchema,
    password: z.string().min(1, 'required').max(128, 'password.weak'),
  })
  .strict();

export const forgotPasswordSchema = z
  .object({
    email: emailSchema,
  })
  .strict();

export const resetPasswordSchema = z
  .object({
    token: z.string().min(20, 'token.invalid').max(512, 'token.invalid'),
    password: passwordSchema,
  })
  .strict();

export const refreshSchema = z
  .object({
    refreshToken: z.string().min(20).max(512).optional(),
  })
  .strict();

export const changePasswordSchema = z
  .object({
    currentPassword: z.string().min(1, 'required').max(128),
    newPassword: passwordSchema,
  })
  .strict();

export const updatePreferencesSchema = z
  .object({
    preferredLanguage: z.enum(LANGUAGE_VALUES),
  })
  .strict();

export const createEmployeeSchema = z
  .object({
    firstName: z.string().trim().min(1, 'required').max(80, 'string.max'),
    lastName: z.string().trim().min(1, 'required').max(80, 'string.max'),
    email: emailSchema,
    phone: phoneSchema,
    jobTitle: z.string().trim().min(2, 'string.min').max(80, 'string.max'),
    employmentStatus: z.enum(Object.values(EMPLOYMENT_STATUSES)).default(EMPLOYMENT_STATUSES.ACTIVE),
    hireDate: z.coerce.date(),
    role: z.enum(ROLE_VALUES),
    password: passwordSchema,
    teamId: objectIdSchema.optional().nullable(),
    preferredLanguage: z.enum(LANGUAGE_VALUES).default('fr'),
  })
  .strict();

export const createTeamSchema = z
  .object({
    name: z.string().trim().min(2, 'string.min').max(80, 'string.max'),
    description: z.string().trim().max(500, 'string.max').optional().default(''),
    leaderId: objectIdSchema.optional().nullable(),
    memberIds: z.array(objectIdSchema).max(100).optional().default([]),
  })
  .strict();

export const createProjectSchema = z
  .object({
    title: z.string().trim().min(2, 'string.min').max(140, 'string.max'),
    description: z.string().trim().max(2000, 'string.max').optional().default(''),
    clientName: z.string().trim().max(140, 'string.max').optional().default(''),
    address: z.string().trim().max(300, 'string.max').optional().default(''),
    city: z.string().trim().max(80, 'string.max').optional().default(''),
    coordinates: coordinatesSchema.optional().nullable(),
    serviceType: z.enum(Object.values(SERVICE_TYPES)),
    assignedTeamId: objectIdSchema.optional().nullable(),
    managerId: objectIdSchema,
    startDate: z.coerce.date().optional().nullable(),
    expectedEndDate: z.coerce.date().optional().nullable(),
    status: z.enum(Object.values(PROJECT_STATUSES)).default(PROJECT_STATUSES.PLANNED),
  })
  .strict();

export const updateProjectSchema = z
  .object({
    status: z.enum(Object.values(PROJECT_STATUSES)).optional(),
    progress: z.number().min(0).max(100).optional(),
    description: z.string().trim().max(2000).optional(),
    managerId: objectIdSchema.optional(),
  })
  .strict();

export const updateEmployeeRoleSchema = z
  .object({
    role: z.enum(ROLE_VALUES),
  })
  .strict();

export const updateEmployeeSchema = z
  .object({
    firstName: z.string().trim().min(1, 'required').max(80, 'string.max'),
    lastName: z.string().trim().min(1, 'required').max(80, 'string.max'),
    email: emailSchema,
    phone: phoneSchema,
    jobTitle: z.string().trim().min(2, 'string.min').max(80, 'string.max'),
    employmentStatus: z.enum(Object.values(EMPLOYMENT_STATUSES)),
    hireDate: z.coerce.date(),
    teamId: objectIdSchema.optional().nullable(),
    preferredLanguage: z.enum(LANGUAGE_VALUES),
  })
  .strict();

export const resetEmployeePasswordSchema = z
  .object({
    password: passwordSchema,
  })
  .strict();

export const createTaskSchema = z
  .object({
    title: z.string().trim().min(2, 'string.min').max(160, 'string.max'),
    description: z.string().trim().max(2000, 'string.max').optional().default(''),
    projectId: objectIdSchema,
    assignedEmployeeIds: z.array(objectIdSchema).max(50).optional().default([]),
    priority: z.enum(Object.values(TASK_PRIORITIES)).default(TASK_PRIORITIES.MEDIUM),
    status: z.enum(Object.values(TASK_STATUSES)).default(TASK_STATUSES.TODO),
    dueDate: z.coerce.date().optional().nullable(),
  })
  .strict();

export const updateTaskSchema = z
  .object({
    title: z.string().trim().min(2, 'string.min').max(160, 'string.max').optional(),
    description: z.string().trim().max(2000, 'string.max').optional(),
    projectId: objectIdSchema.optional(),
    assignedEmployeeIds: z.array(objectIdSchema).max(50).optional(),
    priority: z.enum(Object.values(TASK_PRIORITIES)).optional(),
    status: z.enum(Object.values(TASK_STATUSES)).optional(),
    dueDate: z.coerce.date().optional().nullable(),
    completionNotes: z.string().trim().max(2000, 'string.max').optional(),
  })
  .strict();

const optionalText = (max) => z.preprocess(
  (value) => (Array.isArray(value) ? value[0] : value),
  z.string().trim().max(max, 'string.max').optional().default(''),
);

export const workUpdateSchema = z.object({
  notes: optionalText(2000),
});

export const messageSchema = z.object({
  body: optionalText(2000),
});

export const projectStatusSchema = z
  .object({
    status: z.enum(Object.values(PROJECT_STATUSES)),
  })
  .strict();

export const checkInSchema = z
  .object({
    localDate: localDateSchema,
    location: coordinatesSchema.optional().nullable(),
  })
  .strict();

export const checkOutSchema = checkInSchema;

export const trackingCheckInSchema = z
  .object({
    localDate: localDateSchema,
    permission: z.enum(['granted', 'denied', 'unavailable']),
    location: coordinatesSchema.optional().nullable(),
    checkInCode: z.string().trim().regex(/^OMAR1:[A-Za-z0-9_-]{32,80}$/).optional(),
  })
  .strict();

export const locationUpdateSchema = z
  .object({
    latitude: z.number().gte(-90).lte(90),
    longitude: z.number().gte(-180).lte(180),
    accuracy: z.number().nonnegative().max(100000).optional(),
    speed: z.number().gte(0).max(200).nullable().optional(),
    heading: z.number().gte(0).lt(360).nullable().optional(),
    recordedAt: z.coerce.date(),
    source: z.enum(Object.values(LOCATION_SOURCES)).optional().default(LOCATION_SOURCES.FOREGROUND),
  })
  .strict();

export const employeeIdParamSchema = z.object({
  employeeId: objectIdSchema,
});

export const dailyReportSchema = z
  .object({
    localDate: localDateSchema,
    summary: z.string().trim().min(2, 'string.min').max(2000, 'string.max'),
    blockers: z.string().trim().max(2000, 'string.max').optional().default(''),
  })
  .strict();

export const idParamSchema = z.object({
  id: objectIdSchema,
});

export function requestSchema({ body, query, params } = {}) {
  return z.object({
    body: body || z.object({}).optional().default({}),
    query: query || z.object({}).optional().default({}),
    params: params || z.object({}).optional().default({}),
  });
}
