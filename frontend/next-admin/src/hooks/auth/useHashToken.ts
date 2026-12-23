'use client';

import { useSyncExternalStore } from 'react';

function subscribe(onChange: () => void) {
  window.addEventListener('hashchange', onChange);
  return () => window.removeEventListener('hashchange', onChange);
}

function read() {
  return new URLSearchParams(window.location.hash.slice(1)).get('token') ?? '';
}

/**
 * Token do fragmento (#token=...), que o navegador não manda ao servidor.
 * null = ainda não dá para ler (render do servidor); '' = link sem token.
 */
export function useHashToken(): string | null {
  return useSyncExternalStore<string | null>(subscribe, read, () => null);
}

/** Tira o token da barra de endereço depois de usado. */
export function clearHashToken() {
  window.history.replaceState(null, '', window.location.pathname);
}
