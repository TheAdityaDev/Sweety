import { useMutation, useQuery, useQueryClient } from '@tanstack/react-query';
import { listReadings, saveReading, deleteReading } from '../api/readings.api.js';

export function useReadings(userId, page) {
  return useQuery({
    queryKey: ['readings', userId, page],
    queryFn: ({ signal }) => listReadings(page, signal),
  });
}

export function useReadingActions() {
  const client = useQueryClient();
  const refresh = () =>
    Promise.all([
      client.invalidateQueries({ queryKey: ['readings'] }),
      client.invalidateQueries({ queryKey: ['reports'] }),
    ]);
  const save = useMutation({
    mutationFn: ({ reading, id }) => saveReading(reading, id),
    onSuccess: refresh,
  });
  const remove = useMutation({ mutationFn: deleteReading, onSuccess: refresh });
  return { save, remove };
}
