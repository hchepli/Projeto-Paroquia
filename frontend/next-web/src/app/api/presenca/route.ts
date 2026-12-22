import { apiPost } from "@/lib/api";
import { getClientIp } from "@/lib/clientIp";
import { createRateLimiter } from "@/lib/rateLimit";
import { validatePresence } from "@/utils/presence";

// "Garantir Presença". O navegador fala só com o site; a API continua interna.
// NUNCA registrar em log nome, contato, IP ou o corpo do pedido (LGPD, RNF007).

const MAX_BODY_BYTES = 2048;

// Mesmo valor da API (5 por minuto por IP). Só envios válidos contam.
const checkLimit = createRateLimiter({ limit: 5, windowMs: 60_000 });

const MESSAGES = {
  success: "Presença registrada. Lembre que isso não reserva lugar.",
  origin: "Pedido recusado. Recarregue a página e tente de novo.",
  tooBig: "O texto enviado é grande demais.",
  invalid: "Confira o nome e o contato e tente de novo.",
  tooMany: "Muitas tentativas. Espere um minuto e tente de novo.",
  closed: "Este evento não está mais recebendo confirmações.",
  unavailable: "Não foi possível registrar agora. Tente de novo em alguns minutos.",
};

function reply(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ message }, { status, headers });
}

// O Origin é obrigatório e precisa ser o próprio site (o Caddy preserva o Host).
function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

// Lê o corpo aos pedaços e para no teto, mesmo sem Content-Length. null = grande demais.
async function readLimited(request: Request): Promise<string | null> {
  if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) return null;
  if (!request.body) return "";

  const reader = request.body.getReader();
  const decoder = new TextDecoder();
  let size = 0;
  let text = "";

  for (;;) {
    const { done, value } = await reader.read();
    if (done) return text + decoder.decode();
    size += value.byteLength;
    if (size > MAX_BODY_BYTES) {
      await reader.cancel();
      return null;
    }
    text += decoder.decode(value, { stream: true });
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

// Só o status decide a mensagem: o texto da API nunca chega ao visitante.
function fromApiStatus(status: number) {
  if (status >= 200 && status < 300) return reply(MESSAGES.success, 200);
  if (status === 400) return reply(MESSAGES.invalid, 400);
  if (status === 404 || status === 409 || status === 422) return reply(MESSAGES.closed, status);
  if (status === 429) return reply(MESSAGES.tooMany, 429, { "Retry-After": "60" });

  console.error(`Garantir presença: a API respondeu ${status}.`);
  return reply(MESSAGES.unavailable, 502);
}

export async function POST(request: Request) {
  if (!isSameOrigin(request)) return reply(MESSAGES.origin, 403);

  if (!request.headers.get("content-type")?.startsWith("application/json")) {
    return reply(MESSAGES.invalid, 415);
  }

  const text = await readLimited(request);
  if (text === null) return reply(MESSAGES.tooBig, 413);

  const validation = validatePresence(parseJson(text));
  if (!validation.ok) return reply(validation.message, 400);

  const ip = getClientIp(request.headers);
  const limit = checkLimit(ip ?? "desconhecido");
  if (!limit.allowed) {
    return reply(MESSAGES.tooMany, 429, { "Retry-After": String(limit.retryAfterSeconds) });
  }

  // A API limita por IP: sem repassar, todos os visitantes dividiriam o mesmo limite.
  const headers: Record<string, string> = {};
  if (ip) headers["X-Forwarded-For"] = ip;
  const requestId = request.headers.get("x-request-id");
  if (requestId) headers["X-Request-Id"] = requestId;

  try {
    const response = await apiPost("/attendance-confirmations", validation.data, headers);
    return fromApiStatus(response.status);
  } catch (error) {
    console.error(
      "Garantir presença: a API não respondeu.",
      error instanceof Error ? error.name : "erro desconhecido",
    );
    return reply(MESSAGES.unavailable, 502);
  }
}