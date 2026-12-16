import { headers } from 'next/headers';

const UUID = /^[0-9a-f]{8}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{4}-[0-9a-f]{12}$/i;

/** Sem query e sem ids: só o formato da rota. */
function routeOf(path: string) {
  return path
    .split('?')[0]
    .split('/')
    .map((part) => (/^\d+$/.test(part) || UUID.test(part) ? ':id' : part))
    .join('/');
}

/** Lista branca: nunca loga mensagem, stack, corpo, token ou IP. */
export async function logBackendFailure(method: string, path: string, error: unknown) {
  let requestId: string | undefined;
  try {
    const value = (await headers()).get('x-request-id');
    if (value && UUID.test(value)) requestId = value;
  } catch {
    /* fora de uma request */
  }

  const err = error as { name?: string; cause?: { code?: string } } | undefined;

  console.error(
    JSON.stringify({
      level: 'error',
      msg: 'backend_unavailable',
      requestId,
      method,
      route: routeOf(path),
      error: err?.name ?? 'Unknown',
      code: err?.cause?.code,
    }),
  );
}