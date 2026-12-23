import { describe, expect, it } from "vitest";
import { clampDayKey, getNavigationLimits, getVisibleRange, isAllowedRange } from "@/utils/calendarRange";

const TODAY = "2026-12-21";

describe("getNavigationLimits", () => {
  it("vai de 12 meses atrás até o fim do 5º mês à frente", () => {
    expect(getNavigationLimits(TODAY)).toEqual({ minKey: "2025-12-01", maxKey: "2027-05-31" });
  });

  it("prende o dia dentro dos limites", () => {
    expect(clampDayKey("2027-08-01", TODAY)).toBe("2027-05-31");
    expect(clampDayKey("2020-01-01", TODAY)).toBe("2025-12-01");
  });
});

describe("getVisibleRange", () => {
  it("mês cobre a grade inteira, de domingo a sábado", () => {
    expect(getVisibleRange(TODAY, "month")).toEqual({
      start: "2026-11-29T03:00:00.000Z",
      end: "2027-01-03T02:59:59.999Z",
    });
  });

  it("semana e dia", () => {
    expect(getVisibleRange(TODAY, "week").start).toBe("2026-12-20T03:00:00.000Z");
    expect(getVisibleRange(TODAY, "day").end).toBe("2026-12-22T02:59:59.999Z");
  });
});

describe("isAllowedRange", () => {
  it("aceita a grade do mês atual e do último mês permitido", () => {
    for (const day of [TODAY, "2027-05-31", "2025-12-01"]) {
      const { start, end } = getVisibleRange(day, "month");
      expect(isAllowedRange(start, end, TODAY)).toBe(true);
    }
  });

  it.each([
    ["sem hora", "2026-12-01", "2026-12-31"],
    ["invertido", "2026-12-31T00:00:00Z", "2026-12-01T00:00:00Z"],
    ["longo demais", "2026-12-01T00:00:00Z", "2027-02-01T00:00:00Z"],
    ["futuro demais", "2028-01-01T00:00:00Z", "2028-01-31T00:00:00Z"],
    ["texto", "abc", "def"],
  ])("recusa período %s", (_, start, end) => {
    expect(isAllowedRange(start, end, TODAY)).toBe(false);
  });
});