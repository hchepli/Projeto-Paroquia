// @vitest-environment node
import { describe, it, expect, vi, beforeEach } from 'vitest';

// Função comum (não vi.fn): o teste controla o que headers() faz.
let headersImpl: () => Promise<Headers> = async () => new Headers();
vi.mock('next/headers', () => ({ headers: () => headersImpl() }));

import { forwardedHeaders } from './api';

describe('forwardedHeaders', () => {
  beforeEach(() => {
    headersImpl = async () => new Headers();
  });

  it('repassa X-Forwarded-For e X-Request-Id quando existem', async () => {
    headersImpl = async () =>
      new Headers({
        'x-forwarded-for': '203.0.113.9',
        'x-request-id': '3f2b8c1e-9a4d-4e6f-8b1a-2c3d4e5f6a7b',
      });
    await expect(forwardedHeaders()).resolves.toEqual({
      'X-Forwarded-For': '203.0.113.9',
      'X-Request-Id': '3f2b8c1e-9a4d-4e6f-8b1a-2c3d4e5f6a7b',
    });
  });

  it('omite o que não veio', async () => {
    await expect(forwardedHeaders()).resolves.toEqual({});
  });

  it('fora de request (headers() lança) devolve vazio', async () => {
    headersImpl = () => {
      throw new Error('fora de request');
    };
    await expect(forwardedHeaders()).resolves.toEqual({});
  });
});