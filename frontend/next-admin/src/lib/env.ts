// Validação da NEST_API_URL, usada no boot e em cada request.
// Nunca lança no import: o `next build` do Docker roda sem a variável.
// As mensagens não repetem o valor recebido (pode conter usuário e senha).
export function parseNestApiUrl(value: string | undefined): string {
  const raw = value?.trim();
  if (!raw) throw new Error('NEST_API_URL não está configurada.');

  const invalid = (reason: string) =>
    new Error(`NEST_API_URL inválida: ${reason}. Exemplo: http://api:3000`);

  if (!/^https?:\/\//i.test(raw)) throw invalid('precisa começar com http:// ou https://');

  let url: URL;
  try {
    url = new URL(raw);
  } catch {
    throw invalid('não é um endereço válido');
  }

  if (url.username || url.password) throw invalid('não pode ter usuário ou senha');
  if (url.pathname.replace(/\/+$/, '') || url.search || url.hash) {
    throw invalid('não pode ter caminho, "?" ou "#"');
  }

  return url.origin;
}

export function getNestApiUrl(): string {
  return parseNestApiUrl(process.env.NEST_API_URL);
}