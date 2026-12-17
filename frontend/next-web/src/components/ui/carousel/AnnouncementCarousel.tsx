"use client";

import { useState } from "react";
import AnnouncementCarouselArrows from "@/components/ui/buttons/AnnouncementCarouselArrows";
import ComunicadoCarouselCard from "@/components/ui/cards/ComunicadoCarouselCard";
import { useCarouselItemsPerView } from "@/hooks/useCarouselItemsPerView";
import { Announcement } from "@/types/event/announcement";

interface AnnouncementCarouselProps {
  announcements: Announcement[];
  fallbackImage: string;
}

export default function AnnouncementCarousel({ announcements, fallbackImage }: AnnouncementCarouselProps) {
  // Quantos cards cabem por "página" no breakpoint atual (1 mobile, 2 sm, 3 lg, 4 xl)
  const itemsPerView = useCarouselItemsPerView();
  const [requestedPage, setRequestedPage] = useState(0);

  // Se o breakpoint mudar (ex: resize/rotate), garante que a página atual
  // continua válida em vez de deixar o carrossel "preso"
  const lastPage = Math.max(Math.ceil(announcements.length / itemsPerView) - 1, 0);
  const page = Math.min(requestedPage, lastPage);
  const visible = announcements.slice(page * itemsPerView, (page + 1) * itemsPerView);

  return (
    <section className="w-full flex items-center justify-between gap-3 sm:gap-5 my-16 sm:my-20 lg:my-30">
      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-3 xl:grid-cols-4 gap-4 sm:gap-5 flex-1 min-w-0">
        {visible.map((announcement) => (
          <ComunicadoCarouselCard
            key={announcement.id}
            slug={announcement.slug}
            image={announcement.image ?? fallbackImage}
            imageAlt={announcement.title}
            badgeLabel={announcement.category}
            title={announcement.title}
          />
        ))}
      </div>

      <AnnouncementCarouselArrows
        onNext={() => setRequestedPage(page + 1)}
        onPrevious={() => setRequestedPage(page - 1)}
        canGoNext={page < lastPage}
        canGoPrevious={page > 0}
      />
    </section>
  );
}
