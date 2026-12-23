"use client";

import ScheduleCard from "@/components/ui/cards/ScheduleCard";
import CarouselControls from "@/components/ui/buttons/CarouselControls";
import { ScheduleCarouselTrack } from "@/components/ui/carousel/ScheduleCarouselTrack";
import { useWeeklyScheduleCarousel } from "@/hooks/useWeeklyScheduleCarousel";
import { WeeklyMassScheduleDay } from "@/types/event/weeklyMassSchedule";

interface WeeklyScheduleCarouselProps {
  days: WeeklyMassScheduleDay[];
}

// Só a parte interativa da programação: os dias chegam prontos do servidor.
export default function WeeklyScheduleCarousel({ days }: WeeklyScheduleCarouselProps) {
  const {
    extendedScheduleColumns,
    scheduleCardWidth,
    scheduleIndex,
    scheduleWithTransition,
    handleScheduleNext,
    handleSchedulePrevious,
    handleScheduleTransitionEnd,
    scheduleStep,
  } = useWeeklyScheduleCarousel(days);

  return (
    <>
      <div className="flex w-full justify-between items-center px-6 sm:px-10 lg:pr-17 lg:pl-0">
        <h4>Programação:</h4>
        <CarouselControls onPrevious={handleSchedulePrevious} onNext={handleScheduleNext} />
      </div>

      <ScheduleCarouselTrack
        index={scheduleIndex}
        step={scheduleStep}
        withTransition={scheduleWithTransition}
        onTransitionEnd={handleScheduleTransitionEnd}
        wrapperClassName="px-6 sm:px-10 lg:px-0"
      >
        {extendedScheduleColumns.map((column, i) => (
          <ScheduleCard
            key={i}
            day={column.day}
            items={column.items}
            style={{ minWidth: scheduleCardWidth, width: scheduleCardWidth }}
          />
        ))}
      </ScheduleCarouselTrack>
    </>
  );
}