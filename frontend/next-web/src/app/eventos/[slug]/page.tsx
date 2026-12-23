import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, ChevronLeft } from "lucide-react";
import Container from "@/components/layout/Container";
import EventDetailSidebar from "@/components/ui/cards/EventDetailSidebar";
import EventAlbums from "@/components/ui/cards/EventAlbums";
import EventFaq from "@/components/ui/layout/EventFaq";
import { getEventDetail } from "@/services/eventService";
import { isRegistrationOpen } from "@/utils/presence";

interface EventDetailPageProps {
  params: Promise<{ slug: string }>;
}

const SITE_NAME = "Paróquia Divino Espírito Santo";
const DESCRIPTION_MAX = 160;

export async function generateMetadata({ params }: EventDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();

  try {
    const event = await getEventDetail(slug);
    if (!event) return { title: `Evento não encontrado | ${SITE_NAME}` };

    const title = `${event.name} | ${SITE_NAME}`;
    const description = event.description.slice(0, DESCRIPTION_MAX) || `Evento da ${SITE_NAME}.`;
    // A imagem padrão é um caminho relativo; só vale na prévia se for um endereço completo.
    const hasAbsoluteImage = event.image.startsWith("http");

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        ...(hasAbsoluteImage && { images: [event.image] }),
      },
    };
  } catch (error) {
    console.error("Falha ao montar os metadados do evento:", error);
    return { title: `Evento | ${SITE_NAME}` };
  }
}

export default async function EventDetailPage({ params }: EventDetailPageProps) {
  const { slug } = await params;
  const event = await getEventDetail(slug);
  if (!event) notFound();

  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <Link
        href="/eventos"
        className="inline-flex items-center gap-1 text-sm text-black/60 hover:text-black transition-colors mb-6"
      >
        <ChevronLeft size={16} />
        Voltar para Eventos
      </Link>

      <div className="flex flex-col gap-14">
        <div className="flex flex-col lg:flex-row gap-8 lg:gap-10">
          {/* Conteúdo principal */}
          <div className="flex-1 min-w-0 flex flex-col gap-6">
            <img
              src={event.image}
              alt={event.name}
              className={`w-full h-[220px] sm:h-[320px] lg:h-[400px] object-cover rounded-2xl ${
                event.status === "past" ? "grayscale opacity-70" : ""
              }`}
            />

            <div className="flex flex-col gap-2">
              <div className="flex items-center gap-2 text-black/50 text-sm">
                <CalendarDays size={16} />
                {event.status === "today" && (
                  <span className="font-semibold text-[#701513]">Acontece hoje</span>
                )}
                {event.status === "past" && <span>Evento encerrado</span>}
                {event.status === "future" && <span>Programado</span>}
              </div>

              <h1 className="text-2xl sm:text-3xl lg:text-4xl font-semibold text-black">
                {event.name}
              </h1>

              {event.description && (
                <p className="text-black/70 text-base lg:text-lg leading-relaxed whitespace-pre-line">
                  {event.description}
                </p>
              )}
            </div>

            <EventAlbums albums={event.albums} status={event.status} />
          </div>

          {/* Sidebar fixa */}
          <EventDetailSidebar
            eventId={event.id}
            category={event.category}
            startDate={event.startDate}
            endDate={event.endDate}
            location={event.location}
            registrationOpen={isRegistrationOpen(event.startDate, event.endDate)}
            whatsappHref={event.whatsappHref}
          />
        </div>

        <EventFaq items={event.faq} />
      </div>
    </Container>
  );
}