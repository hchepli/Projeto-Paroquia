import { Suspense } from "react";
import { CalendarDays } from "lucide-react";
import Container from "@/components/layout/Container";
import EventMonthGroups from "@/components/ui/cards/EventMonthGroups";
import PastEventsList from "@/components/ui/layout/PastEventsList";
import { getPastEvents, getUpcomingEvents } from "@/services/eventService";

export default function Eventos() {
    return (
        <Container className="w-full min-h-screen mt-20 pt-20">
            <div className="flex flex-col gap-1 pb-10">
                <div className="flex items-center gap-2 border-b-2 border-[#701513] pb-1">
                    <CalendarDays size={28} className="text-black shrink-0" />
                    <h2 className="text-xl sm:text-2xl lg:text-3xl tracking-wide font-semibold text-black">
                        Eventos da Paróquia
                    </h2>
                </div>
                <p className="text-black/60 text-base sm:text-lg">
                    Confira o que já aconteceu e o que vem por aí na nossa comunidade.
                </p>
            </div>

            <Suspense fallback={<p className="text-black/60 pb-20">Carregando eventos...</p>}>
                <EventsContent />
            </Suspense>
        </Container>
    );
}

async function EventsContent() {
    const [upcoming, past] = await Promise.all([getUpcomingEvents(), getPastEvents(1)]);

    if (upcoming.items.length === 0 && past.items.length === 0) {
        return <p className="text-black/60 pb-20">Nenhum evento cadastrado ainda.</p>;
    }

    return (
        <div className="flex flex-col gap-16 pb-20">
            <section className="flex flex-col gap-8">
                <h2 className="text-xl sm:text-2xl font-semibold text-black">Próximos eventos</h2>
                {upcoming.items.length > 0 ? (
                    <EventMonthGroups events={upcoming.items} />
                ) : (
                    <p className="text-black/60">Nenhum evento programado por enquanto.</p>
                )}
            </section>

            {past.items.length > 0 && (
                <section className="flex flex-col gap-8">
                    <h2 className="text-xl sm:text-2xl font-semibold text-black">Eventos anteriores</h2>
                    <PastEventsList initial={past} />
                </section>
            )}
        </div>
    );
}