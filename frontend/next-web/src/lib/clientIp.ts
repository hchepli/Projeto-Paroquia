import { isIP } from "node:net";

// Em produção o Caddy descarta o X-Forwarded-For do navegador e grava o IP real.
// Vale o último item: é o que foi acrescentado pelo proxy mais próximo.
export function getClientIp(headers: Headers): string | null {
  const last = headers.get("x-forwarded-for")?.split(",").at(-1)?.trim();
  return last && isIP(last) ? last : null;
}