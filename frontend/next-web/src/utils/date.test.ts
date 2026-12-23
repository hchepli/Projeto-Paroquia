import { describe, expect, it } from "vitest";
import { addDaysToKey, getDayBoundIso, getDayKey, getWeekdayName } from "@/utils/date";

describe("getDayKey (fuso de São Paulo)", () => {
  it("missa das 20h de SP (23h UTC) fica no mesmo dia", () => {
    expect(getDayKey("2026-07-22T23:00:00.000Z")).toBe("2026-07-22");
  });

  it("21h30 de SP (00h30 UTC do dia seguinte) continua no dia certo", () => {
    expect(getDayKey("2026-07-23T00:30:00.000Z")).toBe("2026-07-22");
  });

  it("2h59 UTC ainda é o dia anterior em SP; 3h00 UTC já é o dia novo", () => {
    expect(getDayKey("2026-07-23T02:59:59.000Z")).toBe("2026-07-22");
    expect(getDayKey("2026-07-23T03:00:00.000Z")).toBe("2026-07-23");
  });
});

describe("addDaysToKey", () => {
  it("vira o mês e o ano", () => {
    expect(addDaysToKey("2026-12-30", 3)).toBe("2027-01-02");
    expect(addDaysToKey("2026-02-27", 2)).toBe("2026-03-01");
  });
});

describe("getWeekdayName", () => {
  it("devolve o dia da semana por extenso", () => {
    expect(getWeekdayName("2026-07-22")).toBe("Quarta");
    expect(getWeekdayName("2026-07-26")).toBe("Domingo");
  });
});

describe("getDayBoundIso", () => {
  it("início e fim do dia de SP, em UTC", () => {
    expect(getDayBoundIso("2026-07-22", "start")).toBe("2026-07-22T03:00:00.000Z");
    expect(getDayBoundIso("2026-07-22", "end")).toBe("2026-07-23T02:59:59.999Z");
  });
});