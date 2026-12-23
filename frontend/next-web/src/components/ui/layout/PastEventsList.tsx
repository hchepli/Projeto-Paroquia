"use client";

import { useState } from "react";
import EventMonthGroups from "@/components/ui/cards/EventMonthGroups";
import { EventListItem, EventListPage } from "@/types/event/eventListItem";

interface PastEventsListProps {
  initial: EventListPage;
}

// Primeira página vem pronta do servidor; "Ver mais" busca as seguintes em /api/eventos/passados.
export default function PastEventsList({ initial }: PastEventsListProps) {
  const [events, setEvents] = useState<EventListItem[]>(initial.items);
  const [page, setPage] = useState(initial.page);
  const [totalPages, setTotalPages] = useState(initial.totalPages);
  const [loading, setLoading] = useState(false);
  const [failed, setFailed] = useState(false);

  async function loadMore() {
    setLoading(true);
    setFailed(false);
    try {
      const response = await fetch(`/api/eventos/passados?page=${page + 1}`);
      if (!response.ok) throw new Error(String(response.status));
      const next: EventListPage = await response.json();
      setEvents((current) => [...current, ...next.items]);
      setPage(next.page);
      setTotalPages(next.totalPages);
    } catch {
      setFailed(true);
    } finally {
      setLoading(false);
    }
  }

  return (
    <div className="flex flex-col gap-10">
      <EventMonthGroups events={events} />

      {failed && (
        <p className="text-black/70">Não foi possível carregar mais eventos. Tente de novo.</p>
      )}

      {page < totalPages && (
        <button
          type="button"
          onClick={loadMore}
          disabled={loading}
          className="w-fit self-center rounded-full border border-[#701513] px-6 py-3 text-[#701513] hover:bg-[#701513]/5 disabled:opacity-50 transition-colors"
        >
          {loading ? "Carregando..." : "Ver mais eventos"}
        </button>
      )}
    </div>
  );
}