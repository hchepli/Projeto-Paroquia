import { NextRequest } from 'next/server';
import { afterEach, describe, expect, it, vi } from 'vitest';
import { POST } from './route';

vi.mock('@/lib/api', () => ({
  apiFetch: vi.fn().mockRejectedValue(new TypeError('fetch failed')),
}));

afterEach(() => vi.restoreAllMocks());

describe('POST /api/auth/login com a API fora do ar', () => {
  it('devolve 503 e loga sem e-mail nem senha', async () => {
    const log = vi.spyOn(console, 'error').mockImplementation(() => {});
    const req = new NextRequest('http://localhost/api/auth/login', {
      method: 'POST',
      body: JSON.stringify({ email: 'pessoa@exemplo.org', password: 'Segredo123!' }),
    });

    const res = await POST(req);

    expect(res.status).toBe(503);
    expect(log).toHaveBeenCalledOnce();
    const line = String(log.mock.calls[0][0]);
    expect(line).toContain('/auth/login');
    expect(line).not.toContain('pessoa@exemplo.org');
    expect(line).not.toContain('Segredo123!');
  });
});