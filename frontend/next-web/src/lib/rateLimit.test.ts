import { describe, expect, it } from "vitest";
import { createRateLimiter } from "./rateLimit";

const options = { limit: 5, windowMs: 60_000 };

function useUp(check: ReturnType<typeof createRateLimiter>, ip: string, now: number) {
  for (let i = 0; i < 5; i++) expect(check(ip, now).allowed).toBe(true);
}

describe("createRateLimiter", () => {
  it("recusa o 6º pedido do mesmo IP e diz quanto esperar", () => {
    const check = createRateLimiter(options);
    useUp(check, "203.0.113.1", 0);
    expect(check("203.0.113.1", 10_000)).toEqual({ allowed: false, retryAfterSeconds: 50 });
  });

  it("não afeta outro IP", () => {
    const check = createRateLimiter(options);
    useUp(check, "203.0.113.1", 0);
    expect(check("203.0.113.2", 0).allowed).toBe(true);
  });

  it("libera depois da janela, mesmo com recusas no meio", () => {
    const check = createRateLimiter(options);
    useUp(check, "203.0.113.1", 0);
    check("203.0.113.1", 30_000);
    expect(check("203.0.113.1", 60_000).allowed).toBe(true);
  });

  it("não passa do máximo de chaves guardadas", () => {
    const check = createRateLimiter({ limit: 1, windowMs: 60_000, maxKeys: 2 });
    check("a", 0);
    check("b", 0);
    check("c", 0); // tira a mais antiga ("a")
    expect(check("c", 0).allowed).toBe(false);
    expect(check("a", 0).allowed).toBe(true);
  });
});