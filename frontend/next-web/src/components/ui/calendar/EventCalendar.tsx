"use client";

import { Calendar as BigCalendar, dateFnsLocalizer } from "react-big-calendar";
import type { View, Event as BigCalendarEvent } from "react-big-calendar";
import { format, parse, startOfWeek, getDay } from "date-fns";
import { ptBR } from "date-fns/locale";
import { useEffect, useMemo, useState } from "react";
import { useRouter } from "next/navigation";
import "react-big-calendar/lib/css/react-big-calendar.css";
import "./calendar-overrides.css";
import { calendarCategories } from "@/data/event/calendarCategory";
import { toViewTimes, toWallClock } from "@/services/calendarMappers";
import { CalendarEntry } from "@/types/event/calendarEntry";
import { CalendarView, clampDayKey, getVisibleRange } from "@/utils/calendarRange";

const localizer = dateFnsLocalizer({
  format,
  parse,
  startOfWeek: () => startOfWeek(new Date(), { locale: ptBR }),
  getDay,
  locales: { "pt-BR": ptBR },
});

interface CalendarViewEvent extends BigCalendarEvent {
  entry: CalendarEntry;
}

interface EventCalendarProps {
  todayKey: string;
  initialEntries: CalendarEntry[] | null; // null: a busca no servidor falhou
}

// Meio-dia local evita que o dia mude por causa do fuso do visitante.
function keyToDate(dayKey: string): Date {
  return new Date(`${dayKey}T12:00:00`);
}

function eventPropGetter(event: CalendarViewEvent) {
  const category = calendarCategories.find((item) => item.key === event.entry.category);
  return {
    style: {
      backgroundColor: category?.color,
      color: category?.textColor,
      borderRadius: "6px",
      border: "none",
      fontSize: "0.75rem",
      padding: "2px 6px",
    },
  };
}

export default function EventCalendar({ todayKey, initialEntries }: EventCalendarProps) {
  const router = useRouter();
  const [view, setView] = useState<CalendarView>("month");
  const [dayKey, setDayKey] = useState(todayKey);
  const [cache, setCache] = useState<Record<string, CalendarEntry[]>>(() => {
    if (!initialEntries) return {};
    return { [getVisibleRange(todayKey, "month").start + getVisibleRange(todayKey, "month").end]: initialEntries };
  });
  const [failedKey, setFailedKey] = useState<string | null>(null);

  const { start, end } = getVisibleRange(dayKey, view);
  const rangeKey = start + end;
  const entries = cache[rangeKey];
  const failed = failedKey === rangeKey;

  useEffect(() => {
    if (entries || failed) return;

    // Cancela a busca anterior: resposta atrasada não pode trocar a tela.
    const controller = new AbortController();

    async function load() {
      try {
        const params = new URLSearchParams({ start, end });
        const response = await fetch(`/api/calendar?${params}`, { signal: controller.signal });
        if (!response.ok) throw new Error(`Resposta ${response.status}`);
        const data: CalendarEntry[] = await response.json();
        setCache((current) => ({ ...current, [rangeKey]: data }));
      } catch {
        if (!controller.signal.aborted) setFailedKey(rangeKey);
      }
    }

    load();
    return () => controller.abort();
  }, [entries, failed, start, end, rangeKey]);

  const events: CalendarViewEvent[] = useMemo(
    () => (entries ?? []).map((entry) => ({ entry, title: entry.title, ...toViewTimes(entry.start) })),
    [entries],
  );

  function handleSelectEvent(event: CalendarViewEvent) {
    router.push(event.entry.href);
  }

  return (
    <div className="w-full rounded-2xl border border-gray-200 p-6">
      <div role="status" className="min-h-6 text-sm text-black/60">
        {!entries && !failed && "Carregando programação..."}
        {failed && (
          <span>
            Não foi possível carregar a programação.{" "}
            <button type="button" onClick={() => setFailedKey(null)} className="text-[#701513] underline">
              Tentar de novo
            </button>
          </span>
        )}
      </div>

      <BigCalendar
        localizer={localizer}
        events={events}
        culture="pt-BR"
        views={["month", "week", "day"]}
        view={view}
        onView={(next: View) => {
          setFailedKey(null);
          setView(next as CalendarView);
        }}
        date={keyToDate(dayKey)}
        onNavigate={(next: Date) => {
          setFailedKey(null);
          setDayKey(clampDayKey(format(next, "yyyy-MM-dd"), todayKey));
        }}
        getNow={() => toWallClock(new Date())}
        scrollToTime={new Date(1970, 0, 1, 6)}
        onSelectEvent={handleSelectEvent}
        onKeyPressEvent={(event: CalendarViewEvent, keyboard) => {
          if ((keyboard as unknown as KeyboardEvent).key === "Enter") handleSelectEvent(event);
        }}
        eventPropGetter={eventPropGetter}
        style={{ height: 720, cursor: "pointer" }}
        messages={{
          next: "Próximo",
          previous: "Anterior",
          today: "Hoje",
          month: "Mês",
          week: "Semana",
          day: "Dia",
          showMore: (total) => `+${total} mais`,
        }}
      />
    </div>
  );
}