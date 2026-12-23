export interface MassDetail {
  title: string;
  date: string; // "24 de dezembro de 2026"
  weekday: string; // "Quinta"
  time: string; // "20:00"
  isSpecial: boolean;
  location: string;
  notes: string | null;
  pastoralNames: string[];
}