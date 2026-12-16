import { NextResponse } from 'next/server';

// Rota sem login (o navegador envia sozinho). O Caddy já barra corpo > 8 KB;
// aqui o corte protege o log mesmo sem o Caddy na frente (dev).
export const MAX_REPORT_CHARS = 2048;

export function formatCspReport(raw: string): string {
  // Uma linha só: quebra de linha no corpo não pode forjar linhas falsas no log.
  return raw.replace(/\s+/g, ' ').trim().slice(0, MAX_REPORT_CHARS);
}

export async function POST(request: Request) {
  const text = formatCspReport(await request.text());
  if (text) console.warn('[csp-report]', text);
  return new NextResponse(null, { status: 204 });
}