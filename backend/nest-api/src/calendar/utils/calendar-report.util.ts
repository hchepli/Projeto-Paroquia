import {
  formatDateBR,
  formatTimeBR,
} from '../../schedules/utils/schedule-export.util';

export type CalendarReportMass = { title: string; dateTime: Date };
export type CalendarReportEvent = {
  name: string;
  startDate: Date;
  endDate: Date | null;
};
export interface CalendarReportData {
  masses: CalendarReportMass[];
  events: CalendarReportEvent[];
  /** Preenchido quando o período passa do que as missas recorrentes já geraram. */
  recurrenceLimit: Date | null;
}

export interface CalendarCell {
  day: number | null; // null = espaço fora do mês
  active: boolean; // dentro do mês E do período pedido
  items: string[];
}

export interface CalendarMonthPage {
  year: number;
  month: number; // 0-11
  label: string;
  lastYmd: string;
  weeks: CalendarCell[][]; // semanas de segunda a domingo
  massCount: number;
}

const TZ = 'America/Sao_Paulo';
const MONTHS = [
  'Janeiro',
  'Fevereiro',
  'Março',
  'Abril',
  'Maio',
  'Junho',
  'Julho',
  'Agosto',
  'Setembro',
  'Outubro',
  'Novembro',
  'Dezembro',
];

const dayFmt = new Intl.DateTimeFormat('en-CA', {
  timeZone: TZ,
  year: 'numeric',
  month: '2-digit',
  day: '2-digit',
});

const pad2 = (n: number) => String(n).padStart(2, '0');

/** Dia (AAAA-MM-DD) no horário de Brasília. */
export const dayKeyBR = (d: Date) => dayFmt.format(d);

/** "19h30", "19h", "8h". */
export function fmtHour(d: Date): string {
  const [h, m] = formatTimeBR(d).split(':');
  return m === '00' ? `${Number(h)}h` : `${Number(h)}h${m}`;
}

/** Brasília não tem horário de verão desde 2019: offset fixo -03:00. */
export const brtDayStart = (ymd: string) => new Date(`${ymd}T00:00:00-03:00`);
export const brtDayEnd = (ymd: string) => new Date(`${ymd}T23:59:59.999-03:00`);

/** Rejeita datas que não existem (ex.: 2026-02-31). */
export function isRealYmd(ymd: string): boolean {
  const d = new Date(`${ymd}T00:00:00Z`);
  return !Number.isNaN(d.getTime()) && d.toISOString().slice(0, 10) === ymd;
}

const dm = (ymd: string) => `${ymd.slice(8, 10)}/${ymd.slice(5, 7)}`;

export function buildMonthPages(
  startYmd: string,
  endYmd: string,
  masses: CalendarReportMass[],
  events: CalendarReportEvent[],
): CalendarMonthPage[] {
  const byDay = new Map<string, { at: number; text: string }[]>();
  const massCountByMonth = new Map<string, number>();
  const push = (ymd: string, at: number, text: string) => {
    const list = byDay.get(ymd) ?? [];
    list.push({ at, text });
    byDay.set(ymd, list);
  };

  for (const m of masses) {
    const ymd = dayKeyBR(m.dateTime);
    if (ymd < startYmd || ymd > endYmd) continue;
    push(ymd, m.dateTime.getTime(), `${fmtHour(m.dateTime)} – ${m.title}`);
    const key = ymd.slice(0, 7);
    massCountByMonth.set(key, (massCountByMonth.get(key) ?? 0) + 1);
  }

  for (const e of events) {
    const startKey = dayKeyBR(e.startDate);
    const shownKey = startKey < startYmd ? startYmd : startKey;
    if (shownKey > endYmd) continue;
    const clamped = startKey < startYmd;
    const endKey = e.endDate ? dayKeyBR(e.endDate) : startKey;
    let text = clamped ? e.name : `${fmtHour(e.startDate)} – ${e.name}`;
    if (endKey > startKey) text += ` (de ${dm(startKey)} até ${dm(endKey)})`;
    push(
      shownKey,
      clamped ? brtDayStart(shownKey).getTime() : e.startDate.getTime(),
      text,
    );
  }

  const pages: CalendarMonthPage[] = [];
  let y = Number(startYmd.slice(0, 4));
  let m = Number(startYmd.slice(5, 7)) - 1;
  const endY = Number(endYmd.slice(0, 4));
  const endM = Number(endYmd.slice(5, 7)) - 1;

  while (y < endY || (y === endY && m <= endM)) {
    const daysInMonth = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
    const lead = (new Date(Date.UTC(y, m, 1)).getUTCDay() + 6) % 7; // segunda = 0
    const cells: CalendarCell[] = [];

    for (let i = 0; i < lead; i++)
      cells.push({ day: null, active: false, items: [] });
    for (let d = 1; d <= daysInMonth; d++) {
      const ymd = `${y}-${pad2(m + 1)}-${pad2(d)}`;
      const active = ymd >= startYmd && ymd <= endYmd;
      const items = active
        ? (byDay.get(ymd) ?? []).sort((a, b) => a.at - b.at).map((i) => i.text)
        : [];
      cells.push({ day: d, active, items });
    }
    while (cells.length % 7 !== 0)
      cells.push({ day: null, active: false, items: [] });

    const weeks: CalendarCell[][] = [];
    for (let i = 0; i < cells.length; i += 7) weeks.push(cells.slice(i, i + 7));

    pages.push({
      year: y,
      month: m,
      label: MONTHS[m],
      lastYmd: `${y}-${pad2(m + 1)}-${pad2(daysInMonth)}`,
      weeks,
      massCount: massCountByMonth.get(`${y}-${pad2(m + 1)}`) ?? 0,
    });

    m++;
    if (m > 11) {
      m = 0;
      y++;
    }
  }
  return pages;
}

export { formatDateBR };
