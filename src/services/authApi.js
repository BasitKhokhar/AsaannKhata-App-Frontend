import { apiClient } from './apiClient';

export const authApi = {
  register: (payload) => apiClient.post('/auth/admin/register', payload).then((r) => r.data),
  login: (payload) => apiClient.post('/auth/admin/login', payload).then((r) => r.data),
  refresh: (refreshToken) => apiClient.post('/auth/admin/refresh', { refreshToken }).then((r) => r.data),
  updatePassword: (payload) => apiClient.put('/auth/admin/update-password', payload).then((r) => r.data),
  exportData: () => apiClient.get('/auth/admin/export-data').then((r) => r.data),
  requestPasswordReset: (email) => apiClient.post('/auth/admin/password-reset/request', { email }).then((r) => r.data),
  confirmPasswordReset: (payload) => apiClient.post('/auth/admin/password-reset/confirm', payload).then((r) => r.data),
};
