// Limite em memória, por chave (IP), em janela móvel. Serve para uma única
// instância do site; reiniciar o processo zera a contagem.
export interface RateLimitResult {
  allowed: boolean;
  retryAfterSeconds: number;
}

interface RateLimiterOptions {
  limit: number;
  windowMs: number;
  maxKeys?: number;
}

export function createRateLimiter({ limit, windowMs, maxKeys = 10_000 }: RateLimiterOptions) {
  const hits = new Map<string, number[]>();

  // Só roda quando o mapa enche: tira as chaves vencidas e, se preciso, a mais antiga.
  function makeRoom(now: number) {
    for (const [key, times] of hits) {
      if (now - times[times.length - 1] >= windowMs) hits.delete(key);
    }
    if (hits.size >= maxKeys) {
      const oldest = hits.keys().next().value;
      if (oldest !== undefined) hits.delete(oldest);
    }
  }

  return function check(key: string, now: number = Date.now()): RateLimitResult {
    const recent = (hits.get(key) ?? []).filter((time) => now - time < windowMs);

    // Pedido recusado não entra na conta: a janela não fica sendo empurrada.
    if (recent.length >= limit) {
      hits.set(key, recent);
      return { allowed: false, retryAfterSeconds: Math.ceil((recent[0] + windowMs - now) / 1000) };
    }

    if (!hits.has(key) && hits.size >= maxKeys) makeRoom(now);
    recent.push(now);
    hits.set(key, recent);
    return { allowed: true, retryAfterSeconds: 0 };
  };
}