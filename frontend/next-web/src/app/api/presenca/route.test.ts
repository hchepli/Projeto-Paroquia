import { afterEach, beforeEach, describe, expect, it, vi } from "vitest";
import { apiPost } from "@/lib/api";
import { POST } from "./route";

vi.mock("@/lib/api", () => ({ apiPost: vi.fn() }));

const apiPostMock = vi.mocked(apiPost);
const valid = { name: "Maria", contact: "maria@example.com", eventId: 1 };

// Cada teste usa o seu IP: o limite fica na memória do módulo.
function send(ip: string, body: unknown = valid, headers: Record<string, string> = {}) {
  return POST(
    new Request("http://localhost:3002/api/presenca", {
      method: "POST",
      headers: {
        host: "localhost:3002",
        origin: "http://localhost:3002",
        "content-type": "application/json",
        "x-forwarded-for": ip,
        ...headers,
      },
      body: typeof body === "string" ? body : JSON.stringify(body),
    }),
  );
}

beforeEach(() => {
  apiPostMock.mockReset();
  apiPostMock.mockImplementation(async () => new Response("{}", { status: 201 }));
});

afterEach(() => {
  vi.restoreAllMocks();
});

describe("POST /api/presenca", () => {
  it("envia à API só os campos esperados e o IP do visitante", async () => {
    const response = await send("203.0.113.10", { ...valid, extra: "x" });

    expect(response.status).toBe(200);
    expect(apiPostMock).toHaveBeenCalledWith("/attendance-confirmations", valid, {
      "X-Forwarded-For": "203.0.113.10",
    });
  });

  it("recusa o 6º envio do mesmo IP e aceita outro IP", async () => {
    for (let i = 0; i < 5; i++) expect((await send("203.0.113.11")).status).toBe(200);

    const blocked = await send("203.0.113.11");
    expect(blocked.status).toBe(429);
    expect(blocked.headers.get("retry-after")).not.toBeNull();
    expect((await send("203.0.113.12")).status).toBe(200);
    expect(apiPostMock).toHaveBeenCalledTimes(6);
  });

  it("não conta envio inválido no limite", async () => {
    for (let i = 0; i < 6; i++) {
      expect((await send("203.0.113.13", { ...valid, contact: "x" })).status).toBe(400);
    }
    expect((await send("203.0.113.13")).status).toBe(200);
  });

  it.each([{ origin: "http://outro.site" }, { origin: "" }])("recusa Origin %j", async (headers) => {
    expect((await send("203.0.113.14", valid, headers)).status).toBe(403);
    expect(apiPostMock).not.toHaveBeenCalled();
  });

  it("recusa outro tipo de conteúdo", async () => {
    expect((await send("203.0.113.15", valid, { "content-type": "text/plain" })).status).toBe(415);
  });

  it("recusa corpo grande demais", async () => {
    expect((await send("203.0.113.16", { ...valid, name: "x".repeat(3000) })).status).toBe(413);
    expect(apiPostMock).not.toHaveBeenCalled();
  });

  it("recusa JSON quebrado", async () => {
    expect((await send("203.0.113.17", "{")).status).toBe(400);
  });

  it.each([
    [404, 404],
    [409, 409],
    [422, 422],
    [429, 429],
    [500, 502],
  ])("API %i vira %i sem repassar o texto interno", async (apiStatus, expected) => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    apiPostMock.mockResolvedValue(new Response('{"message":"segredo"}', { status: apiStatus }));

    const response = await send(`203.0.113.${100 + (apiStatus % 100)}`);

    expect(response.status).toBe(expected);
    expect(await response.text()).not.toContain("segredo");
  });

  it("responde 502 com a API parada e não registra dado pessoal", async () => {
    const log = vi.spyOn(console, "error").mockImplementation(() => {});
    apiPostMock.mockRejectedValue(new TypeError("falha com maria@example.com"));

    const response = await send("203.0.113.18");

    expect(response.status).toBe(502);
    expect(JSON.stringify(log.mock.calls)).not.toMatch(/maria|203\.0\.113/i);
  });
});