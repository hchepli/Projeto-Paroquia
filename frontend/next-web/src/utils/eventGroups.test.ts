import { describe, expect, it } from "vitest";
import { groupByMonth } from "@/utils/eventGroups";

describe("groupByMonth", () => {
  it("agrupa por mês mantendo a ordem de chegada", () => {
    const groups = groupByMonth([
      { startDate: "2026-08-10T15:00:00.000Z", id: 1 },
      { startDate: "2026-08-20T15:00:00.000Z", id: 2 },
      { startDate: "2026-09-05T15:00:00.000Z", id: 3 },
    ]);

    expect(groups.map(([label]) => label)).toEqual(["Agosto de 2026", "Setembro de 2026"]);
    expect(groups[0][1].map((e) => e.id)).toEqual([1, 2]);
  });

  it("evento às 22h do último dia do mês (SP) não passa para o mês seguinte", () => {
    // 22h de 31/08 em SP = 01h de 01/09 em UTC
    const groups = groupByMonth([{ startDate: "2026-09-01T01:00:00.000Z" }]);
    expect(groups[0][0]).toBe("Agosto de 2026");
  });
});