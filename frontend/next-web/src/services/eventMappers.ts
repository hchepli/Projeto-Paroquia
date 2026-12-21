import { getDayKey } from "@/utils/date";
import {
  EventDetail,
  EventFaqItem,
  EventListItem,
  EventStatus,
} from "@/types/event/eventListItem";
import { EventSlide } from "@/types/event/eventSlide";

export const FALLBACK_EVENT_IMAGE = "/img/hero/eventos-img.png";

// Formato que a API devolve (GET /events e GET /events/slug/:slug). Só vêm eventos ativos.
export interface ApiEvent {
  id: number;
  slug: string;
  name: string;
  description: string | null;
  startDate: string;
  endDate: string | null;
  location: string;
  coverUrl: string | null; // já resolvida pelo back (RN020)
  category: { id: number; name: string } | null;
}

export interface ApiEventDetail extends ApiEvent {
  faq: unknown; // Json? no banco
  albums: { id: number; title: string; slug: string }[];
}

// "Hoje" vale para o dia civil de SP; evento de vários dias é "hoje" em todos eles.
export function getEventStatus(
  startDate: string,
  endDate: string | null,
  now: Date = new Date(),
): EventStatus {
  const today = getDayKey(now);
  const startKey = getDayKey(startDate);
  const endKey = getDayKey(endDate ?? startDate);

  if (startKey <= today && today <= endKey) return "today";
  return endKey < today ? "past" : "future";
}

export function parseFaq(value: unknown): EventFaqItem[] {
  if (!Array.isArray(value)) return [];
  return value.flatMap((item) => {
    if (typeof item !== "object" || item === null) return [];
    const { question, answer } = item as Record<string, unknown>;
    return typeof question === "string" && typeof answer === "string" && question && answer
      ? [{ question, answer }]
      : [];
  });
}

export function toEventListItem(item: ApiEvent, now: Date = new Date()): EventListItem {
  return {
    id: item.id,
    slug: item.slug,
    name: item.name,
    description: item.description ?? "",
    category: item.category?.name ?? null,
    location: item.location,
    startDate: item.startDate,
    endDate: item.endDate,
    image: item.coverUrl ?? FALLBACK_EVENT_IMAGE,
    status: getEventStatus(item.startDate, item.endDate, now),
  };
}

export function toEventSlide(item: ApiEvent): EventSlide {
  const description = item.description ?? "";
  return {
    id: item.id,
    slug: item.slug,
    image: item.coverUrl ?? FALLBACK_EVENT_IMAGE,
    titleLines: [item.name.toUpperCase()],
    description,
    cardTitle: item.name,
    cardDescription: description,
  };
}

// whatsappBase: link do WhatsApp da paróquia, sem a query string (o texto é montado aqui).
export function toEventDetail(
  item: ApiEventDetail,
  whatsappBase: string,
  now: Date = new Date(),
): EventDetail {
  const message = `Olá! Gostaria de garantir minha vaga no evento "${item.name}".`;
  return {
    ...toEventListItem(item, now),
    hasOwnImage: item.coverUrl !== null,
    albums: item.albums.map(({ id, title, slug }) => ({ id, title, slug })),
    faq: parseFaq(item.faq),
    whatsappHref: `${whatsappBase.split("?")[0]}?text=${encodeURIComponent(message)}`,
  };
}