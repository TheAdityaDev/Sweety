import { api } from './client.js';

export const listReadings = (page, signal) => api(`/readings?page=${page}&limit=10`, { signal });

export function saveReading(reading, id) {
  const path = id ? `/readings/${id}` : '/readings';
  return api(path, { method: id ? 'PUT' : 'POST', body: reading });
}

export const deleteReading = (id) => api(`/readings/${id}`, { method: 'DELETE' });
