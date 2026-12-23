export type CalendarCategoryKey = "liturgia" | "eventos";

export interface CalendarCategory {
  key: CalendarCategoryKey;
  label: string;
  color: string;
  textColor: string;
}

export interface CalendarEntry {
  key: string; // "mass-1" ou "event-1": ids de missa e de evento podem se repetir
  title: string;
  start: string; // ISO em UTC
  category: CalendarCategoryKey;
  href: string;
}