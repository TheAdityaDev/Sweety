import { useQuery } from '@tanstack/react-query';
import { getReport, getPatients } from '../api/reports.api.js';

export function useReport(userId, type, date, patientId = null, enabled = true) {
  return useQuery({
    queryKey: ['reports', userId, patientId, type, date],
    queryFn: ({ signal }) => getReport(type, date, patientId, signal),
    enabled,
  });
}

export function usePatients(userId) {
  return useQuery({
    queryKey: ['patients', userId],
    queryFn: ({ signal }) => getPatients(signal),
  });
}
