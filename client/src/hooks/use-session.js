import { useQuery, useQueryClient } from '@tanstack/react-query';
import { getSession, logout } from '../api/auth.api.js';

const key = ['session'];

export function useSession() {
  const client = useQueryClient();
  const session = useQuery({
    queryKey: key,
    queryFn: ({ signal }) => getSession(signal),
    retry: false,
  });

  function setSession(data) {
    client.cancelQueries({ queryKey: key });
    // Drop the previous account's cached reports and readings before switching.
    client.removeQueries({ predicate: (query) => query.queryKey[0] !== 'session' });
    client.setQueryData(key, data);
  }

  async function signOut() {
    await logout();
    setSession(null);
  }

  return { session, setSession, signOut };
}
