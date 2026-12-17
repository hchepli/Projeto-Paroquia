import { connection } from "next/server";

const TIMEOUT_MS = 10_000;

// Só roda no servidor do site: a API não é exposta ao navegador.
async function request(path: string): Promise<Response> {
  // Espera uma visita de verdade: no build ainda não existe API para chamar.
  await connection();

  const baseUrl = process.env.NEST_API_URL;
  if (!baseUrl) throw new Error("NEST_API_URL não está configurada.");

  return fetch(`${baseUrl}${path}`, {
    signal: AbortSignal.timeout(TIMEOUT_MS),
  });
}

async function readJson<T>(res: Response, path: string): Promise<T> {
  if (!res.ok) throw new Error(`A API respondeu ${res.status} em ${path}`);
  return res.json();
}

export async function apiGet<T>(path: string): Promise<T> {
  return readJson<T>(await request(path), path);
}

// Para páginas de detalhe, em que 404 quer dizer "não existe", e não falha.
export async function apiGetOrNull<T>(path: string): Promise<T | null> {
  const res = await request(path);
  return res.status === 404 ? null : readJson<T>(res, path);
}
