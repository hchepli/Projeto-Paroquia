import { apiPost } from "@/lib/api";
import { getClientIp } from "@/lib/clientIp";
import { createRateLimiter } from "@/lib/rateLimit";
import type { FormValidation } from "@/utils/forms";

// Base dos formulários públicos (contato e newsletter). O navegador fala só com o site.
// NUNCA registrar em log o corpo, o e-mail ou o IP (LGPD, RNF007).
const MAX_BODY_BYTES = 16_384; // 2000 letras com acento e escape cabem com folga

interface PublicFormOptions<T> {
  apiPath: string;
  validate: (input: unknown) => FormValidation<T>;
  success: string;
}

function reply(message: string, status: number, headers?: HeadersInit) {
  return Response.json({ message }, { status, headers });
}

function isSameOrigin(request: Request): boolean {
  const origin = request.headers.get("origin");
  if (!origin) return false;
  try {
    return new URL(origin).host === request.headers.get("host");
  } catch {
    return false;
  }
}

function parseJson(text: string): unknown {
  try {
    return JSON.parse(text);
  } catch {
    return null;
  }
}

export function createPublicFormHandler<T>({ apiPath, validate, success }: PublicFormOptions<T>) {
  // Mesmo valor da API: 5 por minuto por IP. Só envios válidos contam.
  const checkLimit = createRateLimiter({ limit: 5, windowMs: 60_000 });
  const unavailable = "Não foi possível enviar agora. Tente de novo em alguns minutos.";
  const tooMany = "Muitas tentativas. Espere um minuto e tente de novo.";

  return async function POST(request: Request): Promise<Response> {
    if (!isSameOrigin(request)) {
      return reply("Pedido recusado. Recarregue a página e tente de novo.", 403);
    }
    if (!request.headers.get("content-type")?.startsWith("application/json")) {
      return reply("Pedido inválido.", 415);
    }
    // Em produção o Caddy também limita o tamanho do corpo.
    if (Number(request.headers.get("content-length") ?? 0) > MAX_BODY_BYTES) {
      return reply("O texto enviado é grande demais.", 413);
    }
    const text = await request.text();
    if (Buffer.byteLength(text) > MAX_BODY_BYTES) {
      return reply("O texto enviado é grande demais.", 413);
    }

    const body = parseJson(text);
    // Campo isca: pessoas não veem; se veio preenchido, é robô. Finge que deu certo.
    if ((body as { website?: unknown } | null)?.website) return reply(success, 200);

    const validation = validate(body);
    if (!validation.ok) return reply(validation.message, 400);

    const ip = getClientIp(request.headers);
    const limit = checkLimit(ip ?? "desconhecido");
    if (!limit.allowed) {
      return reply(tooMany, 429, { "Retry-After": String(limit.retryAfterSeconds) });
    }

    // Sem repassar o IP, todos os visitantes dividiriam o mesmo limite na API.
    const headers: Record<string, string> = {};
    if (ip) headers["X-Forwarded-For"] = ip;
    const requestId = request.headers.get("x-request-id");
    if (requestId) headers["X-Request-Id"] = requestId;

    try {
      const response = await apiPost(apiPath, validation.data, headers);
      if (response.ok) return reply(success, 200);
      if (response.status === 429) return reply(tooMany, 429, { "Retry-After": "60" });
      console.error(`Formulário ${apiPath}: a API respondeu ${response.status}.`);
    } catch (error) {
      console.error(
        `Formulário ${apiPath}: a API não respondeu.`,
        error instanceof Error ? error.name : "erro desconhecido",
      );
    }
    return reply(unavailable, 502);
  };
}