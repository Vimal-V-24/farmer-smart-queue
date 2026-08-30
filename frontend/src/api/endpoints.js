import api from './client';

export const authApi = {
  register: (data) => api.post('/auth/register', data),
  login: (data) => api.post('/auth/login', data),
  me: () => api.get('/auth/me'),
  updateMe: (data) => api.patch('/auth/me', data),
};

export const centreApi = {
  list: () => api.get('/centres'),
  get: (id) => api.get(`/centres/${id}`),
  slots: (id, date) => api.get(`/centres/${id}/slots`, { params: { date } }),
  create: (data) => api.post('/centres', data),
  update: (id, data) => api.patch(`/centres/${id}`, data),
  addCounter: (id, data) => api.post(`/centres/${id}/counters`, data),
  updateCounter: (counterId, data) => api.patch(`/centres/counters/${counterId}`, data),
};

export const catalogApi = {
  crops: () => api.get('/crops'),
  services: () => api.get('/services'),
};

export const bookingApi = {
  create: (data) => api.post('/bookings', data),
  my: () => api.get('/bookings/my'),
  cancel: (id) => api.delete(`/bookings/${id}`),
  checkIn: (id) => api.post(`/bookings/${id}/checkin`),
};

export const kioskApi = {
  verify: (identifier) => api.get(`/kiosk/verify/${identifier}`),
  generateToken: (data) => api.post('/kiosk/token', data),
};

export const queueApi = {
  centreQueue: (centreId, day) => api.get(`/queue/${centreId}`, { params: { day } }),
  tokenStatus: (tokenId) => api.get(`/queue/token/${tokenId}`),
  myActive: () => api.get('/queue/my/active'),
};

export const counterApi = {
  callNext: (id) => api.post(`/counters/${id}/call-next`),
  start: (id) => api.post(`/counters/${id}/start`),
  complete: (id) => api.post(`/counters/${id}/complete`),
  skip: (id) => api.post(`/counters/${id}/skip`),
  absent: (id) => api.post(`/counters/${id}/absent`),
  recall: (tokenId) => api.post(`/counters/recall/${tokenId}`),
};

export const procurementApi = {
  get: (id) => api.get(`/procurement/${id}`),
  my: () => api.get('/procurement/my'),
  byToken: (tokenId) => api.get(`/procurement/by-token/${tokenId}`),
  updateStatus: (id, data) => api.patch(`/procurement/${id}/status`, data),
};

export const paymentApi = {
  forFarmer: (farmerId) => api.get(`/payments/${farmerId}`),
  updateStatus: (id, data) => api.patch(`/payments/${id}`, data),
};

export const notificationApi = {
  my: () => api.get('/notifications'),
  markRead: (id) => api.patch(`/notifications/${id}/read`),
  markAllRead: () => api.patch('/notifications/read-all'),
};

export const adminApi = {
  dashboard: (params) => api.get('/admin/dashboard', { params }),
  analytics: (params) => api.get('/admin/analytics', { params }),
  crops: () => api.get('/admin/crops'),
  createCrop: (data) => api.post('/admin/crops', data),
  updateCrop: (id, data) => api.patch(`/admin/crops/${id}`, data),
  services: () => api.get('/admin/services'),
  createService: (data) => api.post('/admin/services', data),
  updateService: (id, data) => api.patch(`/admin/services/${id}`, data),
  users: (params) => api.get('/admin/users', { params }),
  createUser: (data) => api.post('/admin/users', data),
  updateUserStatus: (id, data) => api.patch(`/admin/users/${id}/status`, data),
};
