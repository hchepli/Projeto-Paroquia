// src/hooks/useIsXl.ts
import { useSyncExternalStore } from "react";

const XL_QUERY = "(min-width: 1280px)"; // breakpoint xl do Tailwind

function subscribe(onChange: () => void) {
  const mql = window.matchMedia(XL_QUERY);
  mql.addEventListener("change", onChange);
  return () => mql.removeEventListener("change", onChange);
}

export function useIsXl() {
  return useSyncExternalStore(
    subscribe,
    () => window.matchMedia(XL_QUERY).matches,
    () => false, // no servidor não existe tela
  );
}