import { afterEach, beforeEach, describe, expect, it, vi } from 'vitest';

const headersMock = vi.fn();
vi.mock('next/headers', () => ({ headers: () => headersMock() }));

const fetchMock = vi.fn().mockResolvedValue(new Response(null, { status: 204 }));

async function loadApi() {
  vi.resetModules();
  vi.stubEnv('NEST_API_URL', 'http://api:3000');
  return import('./api');
}

function sentHeaders(): Record<string, string> {
  const init = fetchMock.mock.calls[0][1] as RequestInit;
  return init.headers as Record<string, string>;
}

describe('apiFetch: repasse do IP do visitante', () => {
  beforeEach(() => {
    fetchMock.mockClear();
    vi.stubGlobal('fetch', fetchMock);
  });

  afterEach(() => {
    vi.unstubAllEnvs();
    vi.unstubAllGlobals();
  });

  it('repassa o X-Forwarded-For recebido do Caddy', async () => {
    headersMock.mockResolvedValue(new Headers({ 'x-forwarded-for': '203.0.113.7' }));
    const { apiFetch } = await loadApi();

    await apiFetch('/masses');

    expect(sentHeaders()['X-Forwarded-For']).toBe('203.0.113.7');
  });

  it('não inventa o header quando ele não veio', async () => {
    headersMock.mockResolvedValue(new Headers());
    const { apiFetch } = await loadApi();

    await apiFetch('/masses');

    expect(sentHeaders()).not.toHaveProperty('X-Forwarded-For');
  });

  it('fora de uma request (headers() lança) segue sem o header', async () => {
    headersMock.mockRejectedValue(new Error('outside request scope'));
    const { apiFetch } = await loadApi();

    await apiFetch('/masses');

    expect(sentHeaders()).not.toHaveProperty('X-Forwarded-For');
    expect(sentHeaders().Authorization).toBeUndefined();
  });
});