import { describe, expect, it } from "vitest";
import { isRegistrationOpen, normalizeContact, PRESENCE_ERRORS, validatePresence } from "./presence";

const valid = { name: "Maria da Silva", contact: "maria@example.com", eventId: 1 };

describe("normalizeContact", () => {
  it("põe o e-mail em minúsculas e sem espaços", () => {
    expect(normalizeContact("  Maria@Example.COM ")).toBe("maria@example.com");
  });

  it("deixa o telefone só com dígitos e sem o +55", () => {
    expect(normalizeContact("+55 (47) 99999-0000")).toBe("47999990000");
  });
});

describe("validatePresence", () => {
  it("aceita e normaliza um envio válido", () => {
    const result = validatePresence({ ...valid, name: "  Maria   da Silva ", extra: "x" });
    expect(result).toEqual({ ok: true, data: valid });
  });

  it("aceita telefone com DDD", () => {
    expect(validatePresence({ ...valid, contact: "(47) 3465-3214" }).ok).toBe(true);
  });

  it.each(["", "a", "<b>Maria</b>", "x".repeat(151)])("recusa o nome %j", (name) => {
    expect(validatePresence({ ...valid, name })).toEqual({ ok: false, message: PRESENCE_ERRORS.name });
  });

  it.each(["", "maria", "maria@", "99999-0000", "ligue 47 99999-0000"])(
    "recusa o contato %j",
    (contact) => {
      expect(validatePresence({ ...valid, contact })).toEqual({
        ok: false,
        message: PRESENCE_ERRORS.contact,
      });
    },
  );

  it.each([0, -1, 1.5, "1", undefined])("recusa o evento %j", (eventId) => {
    expect(validatePresence({ ...valid, eventId }).ok).toBe(false);
  });

  it.each([null, "texto", 10])("recusa um corpo que não é objeto (%j)", (body) => {
    expect(validatePresence(body).ok).toBe(false);
  });
});

describe("isRegistrationOpen", () => {
  const now = new Date("2026-12-21T23:00:00.000Z"); // 20h em Joinville

  it("fica aberto no próprio dia, sem horário de término", () => {
    expect(isRegistrationOpen("2026-12-21T12:00:00.000Z", null, now)).toBe(true);
  });

  it("fecha quando o término já passou", () => {
    expect(isRegistrationOpen("2026-12-21T12:00:00.000Z", "2026-12-21T15:00:00.000Z", now)).toBe(false);
  });

  it("fecha quando o dia do evento passou", () => {
    expect(isRegistrationOpen("2026-12-20T23:00:00.000Z", null, now)).toBe(false);
  });

  it("fica aberto para evento futuro", () => {
    expect(isRegistrationOpen("2026-12-24T23:00:00.000Z", null, now)).toBe(true);
  });
});