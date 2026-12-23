import { Suspense } from "react";
import { connection } from "next/server";
import Container from "@/components/layout/Container";
import HeroSection from "@/components/sections/HeroSection";
import HeroContent from "@/components/ui/layout/HeroContent";
import SectionDivider from "@/components/layout/chevski/SectionDivider";
import TextActionBlock from "@/components/ui/layout/TextActionBlock";
import { PatternedPanel } from "@/components/ui/layout/PaternedPanel";
import WaveText from "@/components/layout/chevski/WaveText";
import EventHeroCarousel from "@/components/sections/EventHeroCarousel";
import WeeklyScheduleCarousel from "@/components/sections/WeeklyScheduleCarousel";
import HomeNewsletterSection from "@/components/sections/HomeNewsletterSection";
import { PARISH, WHATSAPP_LINKS } from "@/constants/parish";
import { getUpcomingEventSlides } from "@/services/eventService";
import { getWeeklyMassSchedule } from "@/services/massService";
import { EventSlide } from "@/types/event/eventSlide";
import { WeeklyMassScheduleDay } from "@/types/event/weeklyMassSchedule";

const EVENTS_BACKGROUND = "/img/hero/eventos-img.png";
const EVENTS_SECTION_CLASS = "scroll-mt-20 sm:scroll-mt-24 lg:scroll-mt-32";

export default function Home() {
  return (
    <>
      <HeroSection backgroundImage="/img/hero/hero-img.png" className="relative">
        <Container className="flex flex-col items-start justify-center gap-3 text-white min-h-screen">
          <HeroContent
            eyebrow="Joinville - SC"
            titleLines={["UM ESPAÇO ABERTO", "PARA TODOS"]}
            description="Veja os próximos horários de missa e os avisos atualizados da paróquia"
            primaryLabel="Ver Horários"
            secondaryLabel="Próximos Eventos"
            primaryHref="#programacao"
            secondaryHref="#proximos-eventos"
          />
        </Container>
        <div className="absolute bottom-[-80px] sm:bottom-[-120px] lg:bottom-[-200px] left-0 z-20 w-full pointer-events-none">
          <WaveText />
        </div>
      </HeroSection>

      <Suspense fallback={<EventsMessage>Carregando eventos...</EventsMessage>}>
        <UpcomingEvents />
      </Suspense>

      <section
        id="programacao"
        className="scroll-mt-20 sm:scroll-mt-24 lg:scroll-mt-32 flex flex-col lg:flex-row justify-center items-center min-h-[100dvh] lg:min-h-[65dvh] gap-5 lg:gap-0 px-6 lg:px-0"
      >
        <TextActionBlock
          title="Com Você em Qualquer Lugar"
          description="Confira nossa agenda presencial e também acompanhe as transmissões ao vivo de onde estiver usando a internet. Veja a programação a seguir:"
          buttonLabel="Ver Transmissão"
          href={PARISH.youtube}
        />

        <div className="flex flex-1 flex-col justify-center items-start gap-5 overflow-hidden w-full">
          <Suspense fallback={<p className="px-6 sm:px-10">Carregando programação...</p>}>
            <WeeklySchedule />
          </Suspense>
        </div>
      </section>

      <Container className="flex justify-center items-center">
        <PatternedPanel className="flex flex-col lg:flex-row justify-center items-center py-10 gap-10 lg:gap-0">
          <TextActionBlock
            title="Faça sua Doação"
            description="A doação é um modo de agradecer a Deus por todas as bênçãos na nossa vida. E também é como plantamos a semente em busca de alguma graça específica."
            buttonLabel="Fazer uma Doação"
            href={WHATSAPP_LINKS.donation}
          />

          <TextActionBlock
            title="Faça seu Testemunho"
            description="A oração sincera é o caminho mais puro para conversar com Deus. Abra seu coração, conte a sua história e compartilhe seu pedido de oração com a paróquia."
            buttonLabel="Conte sua História"
            href={WHATSAPP_LINKS.testimony}
          />
        </PatternedPanel>
      </Container>

      <HomeNewsletterSection />
    </>
  );
}

function EventsMessage({ children }: { children: React.ReactNode }) {
  return (
    <HeroSection backgroundImage={EVENTS_BACKGROUND} align="end" id="proximos-eventos" className={EVENTS_SECTION_CLASS}>
      <p className="text-white pl-5 sm:pl-8 md:pl-17 pb-10">{children}</p>
      <Container>
        <SectionDivider showLogo showName position="left" className="transform translate-y-[5px]" />
      </Container>
    </HeroSection>
  );
}

// Se a API falhar, só esta parte da Home mostra o aviso; o resto continua no ar.
async function UpcomingEvents() {
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();

  let slides: EventSlide[] | null = null;
  try {
    slides = await getUpcomingEventSlides();
  } catch (error) {
    console.error("Falha ao carregar os próximos eventos:", error);
  }

  if (!slides) {
    return <EventsMessage>Não foi possível carregar os próximos eventos. Tente novamente mais tarde.</EventsMessage>;
  }
  if (slides.length === 0) {
    return <EventsMessage>Nenhum evento programado por enquanto.</EventsMessage>;
  }
  return <EventHeroCarousel slides={slides} />;
}

async function WeeklySchedule() {
  await connection();

  let days: WeeklyMassScheduleDay[] | null = null;
  try {
    days = await getWeeklyMassSchedule();
  } catch (error) {
    console.error("Falha ao carregar a programação da semana:", error);
  }

  if (!days) {
    return <p className="px-6 sm:px-10">Não foi possível carregar a programação da semana.</p>;
  }
  return <WeeklyScheduleCarousel days={days} />;
}