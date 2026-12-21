import { cache } from "react";
import { apiGet, apiGetOrNull } from "@/lib/api";
import { contactInfoMock } from "@/data/institutional/contactInfo";
import { EventDetail, EventListPage } from "@/types/event/eventListItem";
import { EventSlide } from "@/types/event/eventSlide";
import {
  ApiEvent,
  ApiEventDetail,
  toEventDetail,
  toEventListItem,
  toEventSlide,
} from "@/services/eventMappers";

interface ApiEventPage {
  data: ApiEvent[];
  page: number;
  totalPages: number;
}

const API_MAX_LIMIT = 100; // máximo que a API aceita por página
const PAST_PAGE_SIZE = 12;
const SLIDES_LIMIT = 6;

// Eventos que ainda não terminaram (inclui os de hoje), do mais próximo para o mais distante.
export async function getUpcomingEvents(): Promise<EventListPage> {
  const result = await apiGet<ApiEventPage>("/events", { period: "upcoming", limit: API_MAX_LIMIT });
  const now = new Date();
  return {
    items: result.data.map((item) => toEventListItem(item, now)),
    page: result.page,
    totalPages: result.totalPages,
  };
}

// Eventos já encerrados, do mais recente para o mais antigo, em páginas.
export async function getPastEvents(page: number): Promise<EventListPage> {
  const result = await apiGet<ApiEventPage>("/events", {
    period: "past",
    limit: PAST_PAGE_SIZE,
    page,
  });
  const now = new Date();
  return {
    items: result.data.map((item) => toEventListItem(item, now)),
    page: result.page,
    totalPages: result.totalPages,
  };
}

export async function getUpcomingEventSlides(): Promise<EventSlide[]> {
  const result = await apiGet<ApiEventPage>("/events", { period: "upcoming", limit: SLIDES_LIMIT });
  return result.data.map(toEventSlide);
}

// `cache` evita chamar a API duas vezes na mesma visita (generateMetadata + página).
export const getEventDetail = cache(async (slug: string): Promise<EventDetail | null> => {
  const item = await apiGetOrNull<ApiEventDetail>(`/events/slug/${encodeURIComponent(slug)}`);
  return item && toEventDetail(item, contactInfoMock.whatsappHref);
});