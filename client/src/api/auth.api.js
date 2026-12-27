import { api } from './client.js';

export async function getSession(signal) {
  try {
    return await api('/auth/me', { signal });
  } catch (error) {
    if (error.status === 401) return null;
    throw error;
  }
}

export const login = (credentials) => api('/auth/login', { method: 'POST', body: credentials });
export const register = (credentials) =>
  api('/auth/register', { method: 'POST', body: credentials });
export const logout = () => api('/auth/logout', { method: 'POST', body: {} });
