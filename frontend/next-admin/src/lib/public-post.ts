/** POST das telas sem login. Nunca lança: falha de rede vira status 0. */
export async function publicPost<T>(url: string, body: unknown) {
  try {
    const res = await fetch(url, {
      method: 'POST',
      headers: { 'Content-Type': 'application/json' },
      body: JSON.stringify(body),
    });
    const data = (await res.json().catch(() => null)) as (T & { message?: string }) | null;
    return {
      ok: res.ok,
      status: res.status,
      data,
      message: data?.message ?? 'Não foi possível concluir. Tente de novo em instantes.',
    };
  } catch {
    return {
      ok: false,
      status: 0,
      data: null,
      message: 'Sem conexão. Verifique sua internet e tente de novo.',
    };
  }
}
