import { getMonthLabel } from "@/utils/date";

// Agrupa por "Mês de Ano" (fuso SP), mantendo a ordem em que os meses aparecem.
export function groupByMonth<T extends { startDate: string }>(items: T[]): Array<[string, T[]]> {
  const groups = new Map<string, T[]>();

  for (const item of items) {
    const label = getMonthLabel(item.startDate);
    const group = groups.get(label);
    if (group) group.push(item);
    else groups.set(label, [item]);
  }

  return Array.from(groups.entries());
}