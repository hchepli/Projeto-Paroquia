import { CalendarEntry } from "@/types/event/calendarEntry";
import { formatEventTime, getDayKey } from "@/utils/date";

// Formato que a API devolve em GET /calendar.
export interface ApiCalendarItem {
  id: number;
  title: string;
  date: string;
  type: "mass" | "event";
  slug?: string;
}

const DURATION_MS = 60 * 60 * 1000; // a API não informa o fim: desenhamos 1h

export function toCalendarEntry(item: ApiCalendarItem): CalendarEntry {
  const isEvent = item.type === "event";
  return {
    key: `${item.type}-${item.id}`,
    title: item.title,
    start: item.date,
    category: isEvent ? "eventos" : "liturgia",
    href: isEvent ? `/eventos/${item.slug}` : `/missas/${item.id}`,
  };
}

// Date cujo relógio local mostra o horário de Joinville, qualquer que seja o fuso
// do visitante. O react-big-calendar só entende o horário local.
export function toWallClock(date: string | Date): Date {
  const [year, month, day] = getDayKey(date).split("-").map(Number);
  const [hour, minute] = formatEventTime(new Date(date).toISOString()).split(":").map(Number);
  return new Date(year, month - 1, day, hour, minute);
}

// Início e fim para desenhar. O fim não passa da meia-noite, senão o item ocuparia dois dias.
export function toViewTimes(startIso: string): { start: Date; end: Date } {
  const start = toWallClock(startIso);
  const endOfDay = new Date(start);
  endOfDay.setHours(23, 59, 0, 0);
  return { start, end: new Date(Math.min(start.getTime() + DURATION_MS, endOfDay.getTime())) };
}