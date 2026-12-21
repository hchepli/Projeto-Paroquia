"use client";

import Container from "@/components/layout/Container";
import HeroSection from "@/components/sections/HeroSection";
import HeroContent from "@/components/ui/layout/HeroContent";
import { CarouselIndicators } from "@/components/ui/buttons/CarouselIndicators";
import { EventCarouselTrack } from "@/components/ui/carousel/EventCarouselTrack";
import SectionDivider from "@/components/layout/chevski/SectionDivider";
import { useEventHeroCarousel } from "@/hooks/useEventHeroCarousel";
import { useIsXl } from "@/hooks/useIsXl";
import { EventSlide } from "@/types/event/eventSlide";

const TRANSITION_MS = 700;
const FADE_MS = 900;

// dimensões do card grande (>= xl) — comportamento original
const CARD_WIDTH = 350;
const GAP = 12;
const PARTIAL_VISIBLE = 180; // quanto do 2º card aparece cortado

// dimensões do card pequeno, só com a imagem (< xl)
const SMALL_CARD_WIDTH = 130;
const SMALL_CARD_HEIGHT = 90;
const SMALL_GAP = 8;
const SMALL_PARTIAL_VISIBLE = 60;

interface EventHeroCarouselProps {
  slides: EventSlide[];
}

// Só a parte interativa da Home: os slides chegam prontos do servidor.
export default function EventHeroCarousel({ slides }: EventHeroCarouselProps) {
  const isXl = useIsXl();

  const activeCardWidth = isXl ? CARD_WIDTH : SMALL_CARD_WIDTH;
  const activeGap = isXl ? GAP : SMALL_GAP;
  const activePartialVisible = isXl ? PARTIAL_VISIBLE : SMALL_PARTIAL_VISIBLE;
  const STEP = activeCardWidth + activeGap;
  const WINDOW_WIDTH = activeCardWidth + activeGap + activePartialVisible;

  const {
    n,
    pos,
    current,
    partialCardIndex,
    trackItems,
    withTransition,
    nextVisible,
    handleTransitionEnd,
    handleIndicatorClick,
  } = useEventHeroCarousel(slides);

  if (!current) return null;

  return (
    <HeroSection
      backgroundImage={current.image}
      align="end"
      id="proximos-eventos"
      className="scroll-mt-20 sm:scroll-mt-24 lg:scroll-mt-32"
    >
      <EventCarouselTrack
        items={trackItems}
        translateX={(pos + 1) * STEP}
        withTransition={withTransition}
        transitionMs={TRANSITION_MS}
        partialCardIndex={partialCardIndex}
        nextVisible={nextVisible}
        fadeMs={FADE_MS}
        onTransitionEnd={handleTransitionEnd}
        windowWidth={WINDOW_WIDTH}
        imageOnly={!isXl}
        cardWidth={SMALL_CARD_WIDTH}
        cardHeight={SMALL_CARD_HEIGHT}
        gap={activeGap}
      />

      <div className="relative flex flex-col lg:flex-row lg:justify-between w-full h-full px-5 sm:px-8 md:pl-17 pt-6 md:pt-10 lg:pt-0 pb-10 sm:pb-16 md:pb-30 pointer-events-none">
        <div className="flex flex-col justify-end flex-1 lg:order-first pointer-events-auto">
          <HeroContent
            key={pos % n}
            titleLines={current.titleLines}
            description={current.description}
            primaryLabel="Saiba Mais"
            secondaryLabel="Garantir Presença"
            primaryHref={`/eventos/${current.slug}`}
            secondaryHref={`/eventos/${current.slug}#garantir-presenca`}
          />
        </div>

        <CarouselIndicators
          count={n}
          activeIndex={pos % n}
          onSelect={handleIndicatorClick}
          className="hidden md:flex mt-4 lg:mt-0 lg:absolute lg:bottom-15 lg:left-17 pointer-events-auto"
        />
      </div>
      <Container>
        <SectionDivider showLogo showName position="left" className="transform translate-y-[5px]" />
      </Container>
    </HeroSection>
  );
}