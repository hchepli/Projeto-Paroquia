import { beforeEach, describe, expect, it, vi } from "vitest";
import { validateNewsletter } from "@/utils/forms";
import { apiPost } from "./api";
import { createPublicFormHandler } from "./publicForm";

vi.mock("./api", () => ({ apiPost: vi.fn() }));

const handler = () =>
  createPublicFormHandler({ apiPath: "/x", validate: validateNewsletter, success: "ok" });

function post(body: object, { ip = "203.0.113.1", origin = "http://site.test" } = {}) {
  return new Request("http://site.test/api/x", {
    method: "POST",
    headers: { "Content-Type": "application/json", origin, host: "site.test", "x-forwarded-for": ip },
    body: JSON.stringify(body),
  });
}

const valid = { email: "a@x.com" };

describe("createPublicFormHandler", () => {
  beforeEach(() => {
    vi.mocked(apiPost).mockReset().mockResolvedValue(new Response(null, { status: 201 }));
  });

  it("repassa o IP do visitante para a API", async () => {
    expect((await handler()(post(valid))).status).toBe(200);
    expect(apiPost).toHaveBeenCalledWith("/x", valid, { "X-Forwarded-For": "203.0.113.1" });
  });

  it("recusa outra origem", async () => {
    expect((await handler()(post(valid, { origin: "http://mal.test" }))).status).toBe(403);
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("campo isca não chega à API", async () => {
    expect((await handler()(post({ ...valid, website: "spam" }))).status).toBe(200);
    expect(apiPost).not.toHaveBeenCalled();
  });

  it("limita por IP, sem afetar outro IP", async () => {
    const send = handler();
    for (let i = 0; i < 5; i++) await send(post(valid));
    expect((await send(post(valid))).status).toBe(429);
    expect((await send(post(valid, { ip: "203.0.113.2" }))).status).toBe(200);
  });

  it("não repassa o texto de erro da API", async () => {
    vi.spyOn(console, "error").mockImplementation(() => {});
    vi.mocked(apiPost).mockResolvedValue(new Response("segredo", { status: 500 }));
    const res = await handler()(post(valid));
    expect(res.status).toBe(502);
    expect(await res.text()).not.toContain("segredo");
  });
});