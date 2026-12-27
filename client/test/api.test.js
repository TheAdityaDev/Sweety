import { afterEach, expect, it, vi } from 'vitest';
import { api } from '../src/api/client.js';

afterEach(() => vi.unstubAllGlobals());

it('rejects HTML returned in place of session data', async () => {
  vi.stubGlobal('fetch', async () => new Response('<html>Unavailable</html>'));
  await expect(api('/auth/me')).rejects.toThrow('Invalid server response');
});

it('preserves the HTTP status when the error body is null', async () => {
  vi.stubGlobal('fetch', async () => new Response('null', { status: 401 }));
  await expect(api('/auth/me')).rejects.toMatchObject({ status: 401 });
});
