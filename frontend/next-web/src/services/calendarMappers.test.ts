import { describe, expect, it } from "vitest";
import { toCalendarEntry, toViewTimes } from "@/services/calendarMappers";

describe("toCalendarEntry", () => {
  it("missa vai para /missas/[id] na cor de liturgia", () => {
    const entry = toCalendarEntry({ id: 7, title: "Missa", date: "2026-12-24T23:00:00.000Z", type: "mass" });
    expect(entry).toMatchObject({ key: "mass-7", category: "liturgia", href: "/missas/7" });
  });

  it("evento vai para /eventos/[slug]", () => {
    const entry = toCalendarEntry({
      id: 7,
      title: "Festa",
      date: "2026-12-24T23:00:00.000Z",
      type: "event",
      slug: "festa",
    });
    expect(entry).toMatchObject({ key: "event-7", category: "eventos", href: "/eventos/festa" });
  });
});

describe("toViewTimes", () => {
  it("mostra o horário de SP e dura 1h", () => {
    const { start, end } = toViewTimes("2026-12-24T23:00:00.000Z");
    expect([start.getDate(), start.getHours()]).toEqual([24, 20]);
    expect(end.getHours()).toBe(21);
  });

  it("missa das 23h30 não invade o dia seguinte", () => {
    const { start, end } = toViewTimes("2026-12-25T02:30:00.000Z");
    expect([start.getDate(), end.getDate(), end.getHours(), end.getMinutes()]).toEqual([24, 24, 23, 59]);
  });
});