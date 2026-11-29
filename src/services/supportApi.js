import { apiClient } from './apiClient';

export const supportApi = {
  getInfo: () => apiClient.get('/notifications/support-info').then((response) => response.data),
};
