import type { Metadata } from "next";
import { connection } from "next/server";
import { Calendar } from "lucide-react";
import Container from "@/components/layout/Container";
import CalendarLegend from "@/components/ui/calendar/CalendarLegend";
import EventCalendar from "@/components/ui/calendar/EventCalendar";
import { getCalendarEntries } from "@/services/calendarService";
import { CalendarEntry } from "@/types/event/calendarEntry";
import { getVisibleRange } from "@/utils/calendarRange";
import { getDayKey } from "@/utils/date";

export const metadata: Metadata = {
  title: "Calendário | Paróquia Divino Espírito Santo",
  description: "Missas e eventos da Paróquia Divino Espírito Santo.",
};

export default async function CalendarioPage() {
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();
  const todayKey = getDayKey(new Date());
  const { start, end } = getVisibleRange(todayKey, "month");

  let initialEntries: CalendarEntry[] | null = null;
  try {
    initialEntries = await getCalendarEntries(start, end);
  } catch (error) {
    console.error("Falha ao carregar o calendário:", error);
  }

  return (
    <Container className="w-full min-h-screen mt-20 pt-20">
      <section className="w-full flex flex-col lg:flex-row gap-4 lg:gap-8 mb-16 sm:mb-20 lg:mb-30">
        <div className="flex flex-1 min-w-0 flex-col gap-4">
          <div className="flex flex-col gap-1">
            <div className="flex items-center gap-2 border-b-2 border-[#701513] pb-1">
              <Calendar size={28} className="text-black shrink-0" />
              <h1 className="text-xl sm:text-2xl lg:text-3xl tracking-wide font-semibold text-black">
                Calendário de Eventos e Missas
              </h1>
            </div>
            <p className="text-black/60 text-base sm:text-lg">
              Acompanhe a programação completa da Paróquia Divino Espírito Santo.
            </p>
          </div>

          <div className="w-full overflow-x-auto">
            <EventCalendar todayKey={todayKey} initialEntries={initialEntries} />
          </div>
        </div>

        <CalendarLegend />
      </section>
    </Container>
  );
}