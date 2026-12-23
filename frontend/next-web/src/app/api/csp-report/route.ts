// Rota sem login (o navegador envia sozinho). O Caddy barra corpo > 8 KB.
const MAX_REPORT_CHARS = 2048;

export async function POST(request: Request) {
  // Uma linha só: quebra de linha no corpo não pode forjar linhas no log.
  const text = (await request.text()).replace(/\s+/g, " ").trim().slice(0, MAX_REPORT_CHARS);
  if (text) console.warn("[csp-report]", text);
  return new Response(null, { status: 204 });
}