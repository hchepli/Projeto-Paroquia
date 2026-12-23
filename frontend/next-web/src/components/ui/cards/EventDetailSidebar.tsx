import { CalendarDays, MapPin } from "lucide-react";
import Button from "@/components/ui/buttons/Button";
import PresenceForm from "@/components/ui/form/PresenceForm";
import { formatEventDate, formatEventTime } from "@/utils/date";

interface EventDetailSidebarProps {
  eventId: number;
  category: string | null;
  startDate: string;
  endDate: string | null;
  location: string;
  registrationOpen: boolean;
  whatsappHref: string;
}

export default function EventDetailSidebar({
  eventId,
  category,
  startDate,
  endDate,
  location,
  registrationOpen,
  whatsappHref,
}: EventDetailSidebarProps) {
  return (
    <aside id="garantir-presenca" className="w-full lg:w-[320px] shrink-0 scroll-mt-28">
      {/* Com o formulário o cartão fica alto: em telas baixas ele rola por dentro. */}
      <div className="lg:sticky lg:top-28 lg:max-h-[calc(100vh-8rem)] lg:overflow-y-auto flex flex-col gap-5 rounded-2xl border border-gray-200 bg-white p-6">
        {category && (
          <span className="w-fit text-xs font-medium rounded-full px-3 py-1 bg-[#701513]/10 text-[#701513]">
            {category}
          </span>
        )}

        <div className="flex flex-col gap-3 text-black/70 text-sm lg:text-base">
          <span className="flex items-start gap-2">
            <CalendarDays size={18} className="shrink-0 mt-0.5" />
            <span>
              {formatEventDate(startDate)} às {formatEventTime(startDate)}
              {endDate && (
                <>
                  {" "}
                  até {formatEventDate(endDate)} às {formatEventTime(endDate)}
                </>
              )}
            </span>
          </span>

          <span className="flex items-start gap-2">
            <MapPin size={18} className="shrink-0 mt-0.5" />
            {location}
          </span>
        </div>

        {registrationOpen ? (
          <>
            <PresenceForm key={eventId} eventId={eventId} />
            <a
              href={whatsappHref}
              target="_blank"
              rel="noopener noreferrer"
              className="text-center text-sm text-black/60 underline hover:text-black"
            >
              Dúvidas? Fale no WhatsApp
            </a>
          </>
        ) : (
          <Button variant="primary" size="default" className="w-full" disabled>
            Confirmações encerradas
          </Button>
        )}
      </div>
    </aside>
  );
}