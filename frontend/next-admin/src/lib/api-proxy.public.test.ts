import { NextRequest } from 'next/server';
import { beforeEach, describe, expect, it, vi } from 'vitest';
import { apiFetch } from '@/lib/api';
import { publicProxy } from '@/lib/api-proxy';

vi.mock('@/lib/api', () => ({ apiFetch: vi.fn() }));
vi.mock('next/headers', () => ({ cookies: vi.fn(), headers: vi.fn() }));

const api = vi.mocked(apiFetch);

function req(body: string, origin = 'http://localhost:3001') {
  return new NextRequest('http://localhost:3001/api/x', {
    method: 'POST',
    headers: { origin, host: 'localhost:3001', 'content-type': 'application/json' },
    body,
  });
}

const answer = (status: number, body: unknown) => new Response(JSON.stringify(body), { status });

describe('publicProxy', () => {
  beforeEach(() => api.mockReset());

  it('recusa Origin de outro site sem chamar a API', async () => {
    const res = await publicProxy(req('{}', 'http://mal.exemplo'), '/x');
    expect(res.status).toBe(403);
    expect(api).not.toHaveBeenCalled();
  });

  it('recusa corpo grande', async () => {
    const res = await publicProxy(req(JSON.stringify({ a: 'x'.repeat(5000) })), '/x');
    expect(res.status).toBe(413);
    expect(api).not.toHaveBeenCalled();
  });

  it('troca o texto do 429 por um em português', async () => {
    api.mockResolvedValue(answer(429, { message: 'ThrottlerException: Too Many Requests' }));
    const res = await publicProxy(req('{}'), '/x');
    expect((await res.json()).message).toContain('Muitas tentativas');
  });

  it('não repassa validação em inglês', async () => {
    api.mockResolvedValue(answer(400, { message: ['email must be an email'] }));
    const res = await publicProxy(req('{}'), '/x');
    expect((await res.json()).message).toBe('Confira os campos e tente de novo.');
  });

  it('não repassa texto interno de erro 500', async () => {
    api.mockResolvedValue(answer(500, { message: 'detalhe interno' }));
    const res = await publicProxy(req('{}'), '/x');
    expect(res.status).toBe(503);
    expect(JSON.stringify(await res.json())).not.toContain('detalhe interno');
  });
});
