import { api } from './client.js';

export function getReport(type, date, patientId, signal) {
  const path = patientId ? `/doctor/patients/${patientId}/reports` : '/reports';
  const query = new URLSearchParams({ date });
  return api(`${path}/${type}?${query}`, { signal });
}

export const getPatients = (signal) => api('/doctor/patients', { signal });
