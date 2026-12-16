import { api } from './api';

function messageForm({ body, file }) {
  const form = new FormData();
  form.append('body', body || '');
  if (file) form.append('image', file);
  return form;
}

function read(response) {
  return {
    items: response.data.data,
    meta: response.data.meta,
    data: response.data.data,
  };
}

export const notificationsApi = {
  list: () => api.get('/notifications', { params: { limit: 20 } }).then((response) => response.data.data),
  unreadCount: () => api.get('/notifications/unread-count').then((response) => response.data.data.count),
  markRead: (id) => api.patch(`/notifications/${id}/read`).then((response) => response.data.data),
  markAllRead: () => api.patch('/notifications/read-all').then((response) => response.data.data),
};

export const employeesApi = {
  list: (params) => api.get('/employees', { params }).then(read),
  create: (body) => api.post('/employees', body).then((response) => response.data.data),
  updateRole: (id, role) => api.patch(`/employees/${id}/role`, { role }).then((response) => response.data.data),
  update: (id, body) => api.patch(`/employees/${id}`, body).then((response) => response.data.data),
  resetPassword: (id, password) => api.patch(`/employees/${id}/password`, { password }).then((response) => response.data.data),
  remove: (id) => api.delete(`/employees/${id}`).then((response) => response.data.data),
};

export const teamsApi = {
  list: (params) => api.get('/teams', { params }).then(read),
  create: (body) => api.post('/teams', body).then((response) => response.data.data),
  update: (id, body) => api.patch(`/teams/${id}`, body).then((response) => response.data.data),
};

export const projectsApi = {
  list: (params) => api.get('/projects', { params }).then(read),
  create: (body) => api.post('/projects', body).then((response) => response.data.data),
  update: (id, body) => api.patch(`/projects/${id}`, body).then((response) => response.data.data),
  updateStatus: (id, status) => api.patch(`/projects/${id}/status`, { status }).then((response) => response.data.data),
  checkInCode: (id) => api.post(`/projects/${id}/check-in-code`).then((response) => response.data.data),
  messages: (id) => api.get(`/projects/${id}/messages`).then((response) => response.data.data),
  addMessage: (id, payload) => api.post(`/projects/${id}/messages`, messageForm(payload)).then((response) => response.data.data),
  photos: (id) => api.get(`/projects/${id}/photos`).then((response) => response.data.data),
  addPhoto: (id, file) => {
    const body = new FormData();
    body.append('image', file);
    return api.post(`/projects/${id}/photos`, body).then((response) => response.data.data);
  },
};

export const tasksApi = {
  list: (params) => api.get('/tasks', { params }).then(read),
  create: (body) => api.post('/tasks', body).then((response) => response.data.data),
  update: (id, body) => api.patch(`/tasks/${id}`, body).then((response) => response.data.data),
  messages: (id) => api.get(`/tasks/${id}/messages`).then((response) => response.data.data),
  addMessage: (id, payload) => api.post(`/tasks/${id}/messages`, messageForm(payload)).then((response) => response.data.data),
  photos: (id) => api.get(`/tasks/${id}/work-updates`).then((response) => response.data.data),
  addPhoto: (id, file) => {
    const body = new FormData();
    body.append('image', file);
    return api.post(`/tasks/${id}/work-updates`, body).then((response) => response.data.data);
  },
};

export const trackingApi = {
  live: (date) => api.get('/tracking/live', { params: { date } }).then((response) => response.data.data),
  status: (date) => api.get('/tracking/status', { params: { date } }).then((response) => response.data.data),
  checkIn: (body) => api.post('/tracking/check-in', body).then((response) => response.data.data),
  checkOut: (body) => api.post('/tracking/check-out', body).then((response) => response.data.data),
  location: (body) => api.post('/tracking/location', body).then((response) => response.data.data),
  history: (employeeId) => api.get(`/tracking/employees/${employeeId}/history`).then((response) => ({
    items: response.data.data || [],
    meta: response.data.meta,
  })),
};

export const dashboardApi = {
  overview: (date) => api.get('/dashboard/overview', { params: { date } }).then((response) => response.data.data),
  calendar: (month) => api.get('/dashboard/calendar', { params: { month } }).then((response) => response.data.data),
  calendarDay: (date) => api.get('/dashboard/calendar/day', { params: { date } }).then((response) => response.data.data),
};

export const accountApi = {
  updateLanguage: (preferredLanguage) => api.patch('/users/me', { preferredLanguage }).then((response) => response.data.data),
  uploadPhoto: (file) => {
    const body = new FormData();
    body.append('photo', file);
    return api.post('/users/me/photo', body).then((response) => response.data.data);
  },
  removePhoto: () => api.delete('/users/me/photo').then((response) => response.data.data),
  changePassword: (body) => api.patch('/users/me/password', body).then((response) => response.data.data),
  forgotPassword: (email) => api.post('/auth/forgot-password', { email }).then((response) => response.data.data),
  resetPassword: (body) => api.post('/auth/reset-password', body).then((response) => response.data.data),
};
