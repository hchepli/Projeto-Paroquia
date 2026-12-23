"use client";

import { useState } from "react";
import { Info, X } from "lucide-react";
import CalendarLegendItem from "@/components/ui/calendar/CalendarLegendItem";
import { calendarCategories } from "@/data/event/calendarCategory";

function LegendItems() {
  return (
    <div className="flex flex-col gap-3">
      {calendarCategories.map((category) => (
        <CalendarLegendItem key={category.key} color={category.color} label={category.label} />
      ))}
    </div>
  );
}

// Em telas grandes fica ao lado do calendário; nas menores, abre por um botão.
export default function CalendarLegend() {
  const [isOpen, setIsOpen] = useState(false);

  return (
    <>
      <div className="hidden lg:flex flex-col items-end gap-4">
        <span className="text-sm text-black/60">Legenda:</span>
        <LegendItems />
      </div>

      <div className="lg:hidden order-first flex justify-end">
        <button
          type="button"
          onClick={() => setIsOpen(true)}
          className="flex items-center gap-2 text-sm font-medium text-[#701513] border border-[#701513] rounded-full px-4 py-2 hover:bg-[#701513]/5 transition-colors"
        >
          <Info size={16} />
          Ver Legenda
        </button>

        {isOpen && (
          <div className="fixed inset-0 z-50 flex items-end sm:items-center justify-center">
            <div className="absolute inset-0 bg-black/40" onClick={() => setIsOpen(false)} />
            <div className="relative bg-white rounded-2xl p-5 m-4 w-full max-w-xs shadow-xl">
              <button
                type="button"
                onClick={() => setIsOpen(false)}
                aria-label="Fechar legenda"
                className="absolute top-3 right-3 text-black/60 hover:text-black transition-colors"
              >
                <X size={20} />
              </button>
              <span className="text-sm text-black/60 block mb-3">Legenda:</span>
              <LegendItems />
            </div>
          </div>
        )}
      </div>
    </>
  );
}