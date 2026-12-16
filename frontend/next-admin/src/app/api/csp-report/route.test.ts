// @vitest-environment node
import { describe, it, expect, vi, afterEach } from 'vitest';
import { POST, formatCspReport, MAX_REPORT_CHARS } from './route';

describe('csp-report', () => {
  afterEach(() => vi.restoreAllMocks());

  it('corta o relatório no limite', () => {
    expect(formatCspReport('a'.repeat(10_000))).toHaveLength(MAX_REPORT_CHARS);
  });

  it('transforma quebras de linha em espaço (uma linha por log)', () => {
    expect(formatCspReport('linha1\nlinha2\r\n  linha3')).toBe('linha1 linha2 linha3');
  });

  it('corpo vazio não loga e responde 204', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    const res = await POST(new Request('http://x/api/csp-report', { method: 'POST', body: '   ' }));
    expect(res.status).toBe(204);
    expect(warn).not.toHaveBeenCalled();
  });

  it('corpo grande loga cortado', async () => {
    const warn = vi.spyOn(console, 'warn').mockImplementation(() => {});
    await POST(new Request('http://x/api/csp-report', { method: 'POST', body: 'b'.repeat(5000) }));
    expect(warn).toHaveBeenCalledWith('[csp-report]', 'b'.repeat(MAX_REPORT_CHARS));
  });
});