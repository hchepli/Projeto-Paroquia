import { describe, expect, it } from "vitest";
import { buildWeeklySchedule, getWeekRange, parseMassId, toMassDetail } from "@/services/massMappers";

// Quarta-feira, 22/07/2026, 12h em SP.
const NOW = new Date("2026-07-22T15:00:00.000Z");

describe("getWeekRange", () => {
  it("vai do início de hoje ao fim do 7º dia, no dia civil de SP", () => {
    expect(getWeekRange(NOW)).toEqual({
      startDate: "2026-07-22T03:00:00.000Z",
      endDate: "2026-07-29T02:59:59.999Z",
    });
  });

  it("às 22h em SP (01h UTC do dia seguinte) ainda conta o dia de SP", () => {
    const night = new Date("2026-07-23T01:00:00.000Z");
    expect(getWeekRange(night).startDate).toBe("2026-07-22T03:00:00.000Z");
  });
});

describe("buildWeeklySchedule", () => {
  it("sempre devolve 7 dias, com Hoje, Amanhã e os dias da semana", () => {
    const days = buildWeeklySchedule([], NOW);
    expect(days.map((d) => d.day)).toEqual([
      "Hoje",
      "Amanhã",
      "Sexta",
      "Sábado",
      "Domingo",
      "Segunda",
      "Terça",
    ]);
    expect(days.every((d) => d.items.length === 0)).toBe(true);
  });

  it("missa das 20h cai no dia certo e aparece como 20:00", () => {
    const days = buildWeeklySchedule(
      [{ id: 1, title: "Missa da noite", dateTime: "2026-07-22T23:00:00.000Z" }],
      NOW,
    );
    expect(days[0].items).toEqual([{ title: "Missa da noite", time: "20:00" }]);
    expect(days[1].items).toEqual([]);
  });

  it("missa das 21h30 (00h30 UTC do dia seguinte) continua no dia de SP", () => {
    const days = buildWeeklySchedule(
      [{ id: 2, title: "Missa tardia", dateTime: "2026-07-23T00:30:00.000Z" }],
      NOW,
    );
    expect(days[0].items).toEqual([{ title: "Missa tardia", time: "21:30" }]);
    expect(days[1].items).toEqual([]);
  });

  it("ordena as missas do dia por horário", () => {
    const days = buildWeeklySchedule(
      [
        { id: 1, title: "Noite", dateTime: "2026-07-23T22:00:00.000Z" },
        { id: 2, title: "Manhã", dateTime: "2026-07-23T10:00:00.000Z" },
      ],
      NOW,
    );
    expect(days[1].items.map((i) => i.title)).toEqual(["Manhã", "Noite"]);
  });

  it("à noite em SP (01h UTC) o 'Hoje' ainda é o dia de SP", () => {
    const night = new Date("2026-07-23T01:00:00.000Z");
    const days = buildWeeklySchedule(
      [{ id: 3, title: "Missa", dateTime: "2026-07-22T23:00:00.000Z" }],
      night,
    );
    expect(days[0].items).toEqual([{ title: "Missa", time: "20:00" }]);
  });
});

describe("parseMassId", () => {
  it("aceita só inteiro positivo", () => {
    expect(parseMassId("12")).toBe(12);
    for (const value of ["0", "-1", "1.5", "abc", "mass-1", "99999999999"]) {
      expect(parseMassId(value)).toBeNull();
    }
  });
});

describe("toMassDetail", () => {
  it("usa o fuso de SP e limpa observação vazia", () => {
    const detail = toMassDetail({
      id: 1,
      title: "Missa de Natal",
      dateTime: "2026-12-25T02:30:00.000Z",
      type: "SPECIAL",
      location: "Igreja Matriz",
      notes: "   ",
      pastoralGroups: [{ pastoralGroup: { id: 3, name: "Liturgia" } }],
    });
    expect(detail).toMatchObject({
      date: "24 de dezembro de 2026",
      weekday: "Quinta",
      time: "23:30",
      isSpecial: true,
      notes: null,
      pastoralNames: ["Liturgia"],
    });
  });
});