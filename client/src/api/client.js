export class ApiError extends Error {
  constructor(message, status, field) {
    super(message);
    this.status = status;
    this.field = field;
  }
}
export async function api(path, { method = 'GET', body, signal } = {}) {
  const response = await fetch('/api' + path, {
    method,
    credentials: 'same-origin',
    signal,
    headers: {
      ...(method !== 'GET' ? { 'X-Sweety-Request': '1' } : {}),
      ...(body !== undefined ? { 'Content-Type': 'application/json' } : {}),
    },
    ...(body !== undefined ? { body: JSON.stringify(body) } : {}),
  });
  if (response.status === 204) return null;
  const data = await response.json().catch((error) => {
    if (error.name === 'AbortError') throw error;
    return null;
  });
  if (!response.ok)
    throw new ApiError(
      data?.message || 'Unable to connect. Please try again.',
      response.status,
      data?.field,
    );
  if (data === null || typeof data !== 'object')
    throw new ApiError('Invalid server response. Please try again.', response.status);
  return data;
}
