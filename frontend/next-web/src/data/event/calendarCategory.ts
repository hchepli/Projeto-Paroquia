import { CalendarCategory } from "@/types/event/calendarEntry";

export const calendarCategories: CalendarCategory[] = [
  // Texto preto no amarelo: branco não tem contraste suficiente.
  { key: "liturgia", label: "Missas e Liturgia", color: "#E8B923", textColor: "#000000" },
  { key: "eventos", label: "Eventos e Festas", color: "#701513", textColor: "#FFFFFF" },
];