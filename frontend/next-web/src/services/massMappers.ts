import {
  addDaysToKey,
  formatEventDate,
  formatEventTime,
  getDayBoundIso,
  getDayKey,
  getWeekdayName,
} from "@/utils/date";
import { MassDetail } from "@/types/event/massDetail";
import { WeeklyMassScheduleDay } from "@/types/event/weeklyMassSchedule";

export const WEEK_DAYS = 7;

// Formato que a API devolve em GET /masses.
export interface ApiMass {
  id: number;
  title: string;
  dateTime: string;
}

// Período a buscar: do início de hoje ao fim do 7º dia, sempre no dia civil de SP.
export function getWeekRange(now: Date = new Date()): { startDate: string; endDate: string } {
  const today = getDayKey(now);
  return {
    startDate: getDayBoundIso(today, "start"),
    endDate: getDayBoundIso(addDaysToKey(today, WEEK_DAYS - 1), "end"),
  };
}

function getDayLabel(dayKey: string, offset: number): string {
  if (offset === 0) return "Hoje";
  if (offset === 1) return "Amanhã";
  return getWeekdayName(dayKey);
}

// Sempre devolve os 7 dias, mesmo sem missa (o carrossel precisa das colunas).
export function buildWeeklySchedule(
  masses: ApiMass[],
  now: Date = new Date(),
): WeeklyMassScheduleDay[] {
  const today = getDayKey(now);
  const sorted = [...masses].sort((a, b) => Date.parse(a.dateTime) - Date.parse(b.dateTime));

  return Array.from({ length: WEEK_DAYS }, (_, offset) => {
    const dayKey = addDaysToKey(today, offset);
    const items = sorted
      .filter((mass) => getDayKey(mass.dateTime) === dayKey)
      .map((mass) => ({ title: mass.title, time: formatEventTime(mass.dateTime) }));

    return { day: getDayLabel(dayKey, offset), date: dayKey, items };
  });
}

// Formato que a API devolve em GET /masses/:id.
export interface ApiMassDetail extends ApiMass {
  type: "COMMON" | "SPECIAL";
  location: string;
  notes: string | null;
  pastoralGroups: { pastoralGroup: { id: number; name: string } }[];
}

// Só números inteiros positivos; qualquer outra coisa é "não existe".
export function parseMassId(value: string): number | null {
  return /^[1-9]\d{0,8}$/.test(value) ? Number(value) : null;
}

export function toMassDetail(mass: ApiMassDetail): MassDetail {
  return {
    title: mass.title,
    date: formatEventDate(mass.dateTime),
    weekday: getWeekdayName(getDayKey(mass.dateTime)),
    time: formatEventTime(mass.dateTime),
    isSpecial: mass.type === "SPECIAL",
    location: mass.location,
    notes: mass.notes?.trim() || null,
    pastoralNames: mass.pastoralGroups.map((link) => link.pastoralGroup.name),
  };
}