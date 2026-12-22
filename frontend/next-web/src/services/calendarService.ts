import { apiGet } from "@/lib/api";
import { ApiCalendarItem, toCalendarEntry } from "@/services/calendarMappers";
import { CalendarEntry } from "@/types/event/calendarEntry";

// Só no servidor. O navegador usa GET /api/calendar.
export async function getCalendarEntries(start: string, end: string): Promise<CalendarEntry[]> {
  const items = await apiGet<ApiCalendarItem[]>("/calendar", { start, end });
  return items.map(toCalendarEntry);
}