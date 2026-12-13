import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';
import { ApiError, apiClient, configureApiClient } from './client';

describe('apiClient', () => {
  const fetchMock = vi.fn();
  const onUnauthorized = vi.fn();

  beforeEach(() => {
    vi.stubGlobal('fetch', fetchMock);
    configureApiClient({
      getToken: () => 'jwt-token-123',
      onUnauthorized,
    });
  });

  afterEach(() => {
    vi.unstubAllGlobals();
    vi.clearAllMocks();
  });

  it('attaches the Bearer token and returns parsed JSON', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([{ id: 'evt-1', name: 'Jazz Night' }]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    const events = await apiClient.getUpcomingEvents();

    expect(events).toHaveLength(1);
    const [, init] = fetchMock.mock.calls[0] as [string, RequestInit];
    const headers = init.headers as Headers;
    expect(headers.get('Authorization')).toBe('Bearer jwt-token-123');
  });

  it('triggers onUnauthorized when a protected endpoint returns 401', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Token expired' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(apiClient.getMyBookings()).rejects.toThrow(ApiError);
    expect(onUnauthorized).toHaveBeenCalledTimes(1);
  });

  it('does not trigger onUnauthorized on login 401 failures', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify({ error: 'Invalid email or password' }), {
        status: 401,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await expect(
      apiClient.login({ email: 'a@b.com', password: 'wrong' })
    ).rejects.toThrow('Invalid email or password');
    expect(onUnauthorized).not.toHaveBeenCalled();
  });

  it('omits empty filter fields when calling searchEvents', async () => {
    fetchMock.mockResolvedValueOnce(
      new Response(JSON.stringify([]), {
        status: 200,
        headers: { 'Content-Type': 'application/json' },
      })
    );

    await apiClient.searchEvents({ q: 'jazz', venue: '   ', category: 'concert' });

    const [url] = fetchMock.mock.calls[0] as [string];
    expect(url).toContain('/events/search?q=jazz&category=concert');
    expect(url).not.toContain('venue=');
  });
});
