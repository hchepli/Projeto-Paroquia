import EventListCard from "@/components/ui/cards/EventListCard";
import { EventListItem } from "@/types/event/eventListItem";
import { groupByMonth } from "@/utils/eventGroups";

interface EventMonthGroupsProps {
  events: EventListItem[];
}

// Lista os eventos agrupados por mês, na ordem em que já chegaram.
export default function EventMonthGroups({ events }: EventMonthGroupsProps) {
  return (
    <div className="flex flex-col gap-14">
      {groupByMonth(events).map(([monthLabel, monthEvents]) => (
        <section key={monthLabel} className="flex flex-col gap-5">
          <h3 className="text-lg sm:text-xl font-semibold text-black/80 tracking-wide">{monthLabel}</h3>

          <div className="flex flex-col gap-5">
            {monthEvents.map((event) => (
              <EventListCard
                key={event.id}
                slug={event.slug}
                name={event.name}
                description={event.description}
                category={event.category}
                location={event.location}
                startDate={event.startDate}
                image={event.image}
                status={event.status}
              />
            ))}
          </div>
        </section>
      ))}
    </div>
  );
}