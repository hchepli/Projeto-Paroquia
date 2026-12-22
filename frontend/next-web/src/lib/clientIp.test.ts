import { describe, expect, it } from "vitest";
import { getClientIp } from "./clientIp";

const withHeader = (value: string) => new Headers({ "x-forwarded-for": value });

describe("getClientIp", () => {
  it("usa o último item do X-Forwarded-For", () => {
    expect(getClientIp(withHeader("198.51.100.9, 203.0.113.7"))).toBe("203.0.113.7");
  });

  it("aceita IPv6", () => {
    expect(getClientIp(withHeader("2001:db8::1"))).toBe("2001:db8::1");
  });

  it("devolve null sem header ou com texto que não é IP", () => {
    expect(getClientIp(new Headers())).toBeNull();
    expect(getClientIp(withHeader("abc"))).toBeNull();
  });
});