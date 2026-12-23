import { addDaysToKey, getDayBoundIso } from "@/utils/date";

export type CalendarView = "month" | "week" | "day";

export const MAX_RANGE_DAYS = 45; // a grade do mês mostra no máximo 6 semanas
export const PAST_MONTHS = 12;
export const FUTURE_MONTHS = 5; // a API só gera missas recorrentes até 26 semanas
const GRID_MARGIN_DAYS = 7; // dias dos meses vizinhos que aparecem na grade
const DAY_MS = 24 * 60 * 60 * 1000;

const ISO_WITH_OFFSET = /^\d{4}-\d{2}-\d{2}T\d{2}:\d{2}(:\d{2}(\.\d{1,9})?)?(Z|[+-]\d{2}:\d{2})$/;

// Dia "AAAA-MM-DD" a partir de ano, mês (0 a 11, pode estourar) e dia (0 = último do mês anterior).
function toKey(year: number, monthIndex: number, day: number): string {
  return new Date(Date.UTC(year, monthIndex, day)).toISOString().slice(0, 10);
}

function weekdayOf(dayKey: string): number {
  return new Date(`${dayKey}T00:00:00.000Z`).getUTCDay();
}

export function getNavigationLimits(todayKey: string): { minKey: string; maxKey: string } {
  const [year, month] = todayKey.split("-").map(Number);
  return {
    minKey: toKey(year, month - 1 - PAST_MONTHS, 1),
    maxKey: toKey(year, month + FUTURE_MONTHS, 0),
  };
}

export function clampDayKey(dayKey: string, todayKey: string): string {
  const { minKey, maxKey } = getNavigationLimits(todayKey);
  if (dayKey < minKey) return minKey;
  return dayKey > maxKey ? maxKey : dayKey;
}

// Período que aparece na tela, em ISO, com as semanas começando no domingo.
export function getVisibleRange(dayKey: string, view: CalendarView): { start: string; end: string } {
  let from = dayKey;
  let to = dayKey;

  if (view !== "day") {
    const [year, month] = dayKey.split("-").map(Number);
    const first = view === "month" ? toKey(year, month - 1, 1) : dayKey;
    const last = view === "month" ? toKey(year, month, 0) : dayKey;
    from = addDaysToKey(first, -weekdayOf(first));
    to = addDaysToKey(last, 6 - weekdayOf(last));
  }

  return { start: getDayBoundIso(from, "start"), end: getDayBoundIso(to, "end") };
}

// Validação do Route Handler: o navegador não escolhe períodos livres.
export function isAllowedRange(start: string, end: string, todayKey: string): boolean {
  if (!ISO_WITH_OFFSET.test(start) || !ISO_WITH_OFFSET.test(end)) return false;

  const startMs = Date.parse(start);
  const endMs = Date.parse(end);
  if (Number.isNaN(startMs) || Number.isNaN(endMs)) return false;
  if (startMs > endMs || endMs - startMs > MAX_RANGE_DAYS * DAY_MS) return false;

  const { minKey, maxKey } = getNavigationLimits(todayKey);
  const min = Date.parse(getDayBoundIso(addDaysToKey(minKey, -GRID_MARGIN_DAYS), "start"));
  const max = Date.parse(getDayBoundIso(addDaysToKey(maxKey, GRID_MARGIN_DAYS), "end"));
  return startMs >= min && endMs <= max;
}