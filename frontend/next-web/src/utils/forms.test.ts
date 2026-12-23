import { describe, expect, it } from "vitest";
import { validateContact, validateNewsletter } from "./forms";

describe("validateContact", () => {
  const valid = { name: " Ana ", email: "ANA@x.com", message: "Olá, tudo bem?" };

  it("limpa espaços e põe o e-mail em minúsculas", () => {
    expect(validateContact(valid)).toEqual({
      ok: true,
      data: { name: "Ana", email: "ana@x.com", message: "Olá, tudo bem?" },
    });
  });

  it.each([
    { ...valid, name: "A" },
    { ...valid, name: "<b>Ana" },
    { ...valid, email: "ana@" },
    { ...valid, message: "oi" },
    { ...valid, message: "a".repeat(2001) },
    null,
  ])("recusa %o", (input) => expect(validateContact(input).ok).toBe(false));
});

describe("validateNewsletter", () => {
  it("aceita e-mail válido e recusa o resto", () => {
    expect(validateNewsletter({ email: "a@x.com" }).ok).toBe(true);
    expect(validateNewsletter({ email: "a" }).ok).toBe(false);
  });
});