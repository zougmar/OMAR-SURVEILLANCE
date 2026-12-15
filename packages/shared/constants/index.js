export const ROLES = {
  OWNER: 'OWNER',
  ADMIN: 'ADMIN',
  MANAGER: 'MANAGER',
  TEAM_LEADER: 'TEAM_LEADER',
  TECHNICIAN: 'TECHNICIAN',
};

export const ROLE_VALUES = Object.values(ROLES);

export const LANGUAGES = {
  FR: 'fr',
  AR: 'ar',
  EN: 'en',
};

export const LANGUAGE_VALUES = Object.values(LANGUAGES);
export const DEFAULT_LANGUAGE = LANGUAGES.FR;

export const EMPLOYMENT_STATUSES = {
  ACTIVE: 'active',
  INACTIVE: 'inactive',
  ON_LEAVE: 'on_leave',
  TERMINATED: 'terminated',
};

export const PROJECT_STATUSES = {
  DRAFT: 'draft',
  PLANNED: 'planned',
  IN_PROGRESS: 'in_progress',
  ON_HOLD: 'on_hold',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const ACTIVE_PROJECT_STATUSES = [
  PROJECT_STATUSES.PLANNED,
  PROJECT_STATUSES.IN_PROGRESS,
];

export const TASK_STATUSES = {
  TODO: 'todo',
  IN_PROGRESS: 'in_progress',
  BLOCKED: 'blocked',
  COMPLETED: 'completed',
  CANCELLED: 'cancelled',
};

export const OPEN_TASK_STATUSES = [
  TASK_STATUSES.TODO,
  TASK_STATUSES.IN_PROGRESS,
  TASK_STATUSES.BLOCKED,
];

export const TASK_PRIORITIES = {
  LOW: 'low',
  MEDIUM: 'medium',
  HIGH: 'high',
  URGENT: 'urgent',
};

export const SERVICE_TYPES = {
  CCTV: 'cctv',
  SECURITY_SYSTEMS: 'security_systems',
  NETWORKING: 'networking',
  MAINTENANCE: 'maintenance',
  OTHER: 'other',
};

export const ATTENDANCE_STATUSES = {
  CHECKED_IN: 'checked_in',
  CHECKED_OUT: 'checked_out',
};

export const TRACKING_STATUSES = {
  ACTIVE: 'TRACKING_ACTIVE',
  INACTIVE: 'TRACKING_INACTIVE',
  PERMISSION_DENIED: 'LOCATION_PERMISSION_DENIED',
  UNAVAILABLE: 'LOCATION_UNAVAILABLE',
  STALE: 'LOCATION_STALE',
  CHECKED_OUT: 'CHECKED_OUT',
};

export const LOCATION_SOURCES = {
  FOREGROUND: 'foreground',
  BACKGROUND: 'background',
  QUEUED: 'queued',
};

export const LOCATION_POLICY = {
  intervalMs: 30_000,
  minDistanceMeters: 25,
  staleMs: 90_000,
  retentionDays: 90,
  maxFutureSkewMs: 2 * 60 * 1000,
};

export const CLIENT_TYPES = {
  WEB: 'web',
  MOBILE: 'mobile',
};

export const SOCKET_EVENTS = {
  ATTENDANCE_UPDATED: 'attendance:updated',
  EMPLOYEE_ATTENDANCE_UPDATED: 'employee:attendance:updated',
  LOCATION_UPDATE: 'employee:location:update',
  TRACKING_STARTED: 'employee:tracking:started',
  TRACKING_STOPPED: 'employee:tracking:stopped',
  TASK_UPDATED: 'task:updated',
  PROJECT_UPDATED: 'project:updated',
  NOTIFICATION_NEW: 'notification:new',
  WORK_UPDATE: 'work:update',
};

export const SOCKET_ROOM = {
  user: (id) => `user:${id}`,
  role: (role) => `role:${role}`,
  project: (id) => `project:${id}`,
  team: (id) => `team:${id}`,
};

export const ERROR_CODES = {
  VALIDATION_ERROR: 'VALIDATION_ERROR',
  UNAUTHORIZED: 'UNAUTHORIZED',
  INVALID_CREDENTIALS: 'INVALID_CREDENTIALS',
  FORBIDDEN: 'FORBIDDEN',
  NOT_FOUND: 'NOT_FOUND',
  CONFLICT: 'CONFLICT',
  RATE_LIMITED: 'RATE_LIMITED',
  INVALID_TOKEN: 'INVALID_TOKEN',
  TOKEN_REUSE: 'TOKEN_REUSE',
  ACCOUNT_INACTIVE: 'ACCOUNT_INACTIVE',
  FILE_TOO_LARGE: 'FILE_TOO_LARGE',
  INVALID_FILE_TYPE: 'INVALID_FILE_TYPE',
  ENV_INVALID: 'ENV_INVALID',
  INTERNAL_ERROR: 'INTERNAL_ERROR',
};

export const API_PREFIX = '/api/v1';

export const API_ROUTES = {
  health: '/health',
  auth: {
    login: '/auth/login',
    logout: '/auth/logout',
    refresh: '/auth/refresh',
    forgotPassword: '/auth/forgot-password',
    resetPassword: '/auth/reset-password',
    me: '/auth/me',
  },
  users: {
    me: '/users/me',
    password: '/users/me/password',
  },
  dashboard: {
    overview: '/dashboard/overview',
    home: '/dashboard/home',
  },
  employees: '/employees',
  projects: '/projects',
  teams: '/teams',
  tasks: '/tasks',
  attendance: {
    checkIn: '/attendance/check-in',
    checkOut: '/attendance/check-out',
    today: '/attendance/today',
    me: '/attendance/me',
  },
  tracking: {
    checkIn: '/tracking/check-in',
    checkOut: '/tracking/check-out',
    location: '/tracking/location',
    live: '/tracking/live',
    status: '/tracking/status',
    employeeLocation: '/tracking/employees/:employeeId/location',
    employeeHistory: '/tracking/employees/:employeeId/history',
  },
  notifications: '/notifications',
  reports: '/reports',
  files: '/files',
};

export const MAX_IMAGE_BYTES = 5 * 1024 * 1024;
export const ALLOWED_IMAGE_TYPES = ['image/jpeg', 'image/png', 'image/webp'];
