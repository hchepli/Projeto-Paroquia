import { connection } from "next/server";

const TIMEOUT_MS = 10_000;

type QueryValue = string | number | undefined;
export type ApiQuery = Record<string, QueryValue>;

function buildPath(path: string, query?: ApiQuery): string {
  if (!query) return path;
  const params = new URLSearchParams();
  for (const [key, value] of Object.entries(query)) {
    if (value !== undefined) params.set(key, String(value));
  }
  const qs = params.toString();
  return qs ? `${path}?${qs}` : path;
}

function getBaseUrl(): string {
  const baseUrl = process.env.NEST_API_URL;
  if (!baseUrl) throw new Error("NEST_API_URL não está configurada.");
  return baseUrl;
}

// Só roda no servidor do site: a API não é exposta ao navegador.
async function request(path: string): Promise<Response> {
  // Espera uma visita de verdade: no build ainda não existe API para chamar.
  await connection();

  return fetch(`${getBaseUrl()}${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function readJson<T>(res: Response, path: string): Promise<T> {
  if (!res.ok) throw new Error(`A API respondeu ${res.status} em ${path}`);
  return res.json();
}

export async function apiGet<T>(path: string, query?: ApiQuery): Promise<T> {
  const fullPath = buildPath(path, query);
  return readJson<T>(await request(fullPath), fullPath);
}

// Para páginas de detalhe, em que 404 quer dizer "não existe", e não falha.
export async function apiGetOrNull<T>(path: string, query?: ApiQuery): Promise<T | null> {
  const fullPath = buildPath(path, query);
  const res = await request(fullPath);
  return res.status === 404 ? null : readJson<T>(res, fullPath);
}

// Escrita. Devolve a resposta crua: quem chama decide o que mostrar para cada status.
export async function apiPost(
  path: string,
  body: unknown,
  headers: Record<string, string> = {},
): Promise<Response> {
  return fetch(`${getBaseUrl()}${path}`, {
    method: "POST",
    headers: { "Content-Type": "application/json", ...headers },
    body: JSON.stringify(body),
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}