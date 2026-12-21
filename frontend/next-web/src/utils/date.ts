// O servidor roda em UTC: sem fuso fixo, os horários sairiam 3 horas adiantados.
const TIME_ZONE = "America/Sao_Paulo";

// O Brasil não tem horário de verão desde 2019: o fuso de Joinville é sempre UTC-3.
const SAO_PAULO_OFFSET = "-03:00";

const WEEKDAY_NAMES = ["Domingo", "Segunda", "Terça", "Quarta", "Quinta", "Sexta", "Sábado"];

/**
 * Formata uma data ISO para "22 de julho de 2026" (pt-BR).
 */
export function formatEventDate(isoDate: string): string {
    return new Date(isoDate).toLocaleDateString("pt-BR", {
        timeZone: TIME_ZONE,
        day: "2-digit",
        month: "long",
        year: "numeric",
    });
}

/**
 * Formata o horário de uma data ISO para "19:00" (pt-BR).
 */
export function formatEventTime(isoDate: string): string {
    return new Date(isoDate).toLocaleTimeString("pt-BR", {
        timeZone: TIME_ZONE,
        hour: "2-digit",
        minute: "2-digit",
    });
}

/**
 * Retorna o rótulo do mês/ano de uma data ISO, com a primeira letra
 * maiúscula. Ex: "2026-07-22" -> "Julho de 2026".
 */
export function getMonthLabel(isoDate: string): string {
    const label = new Date(isoDate).toLocaleDateString("pt-BR", {
        timeZone: TIME_ZONE,
        month: "long",
        year: "numeric",
    });
    return label.charAt(0).toUpperCase() + label.slice(1);
}

/**
 * Dia civil em Joinville, no formato "AAAA-MM-DD".
 * Ex: "2026-07-23T00:30:00Z" (21h30 do dia 22 em SP) -> "2026-07-22".
 */
export function getDayKey(date: string | Date): string {
    return new Date(date).toLocaleDateString("en-CA", { timeZone: TIME_ZONE });
}

/**
 * Soma dias a um dia civil "AAAA-MM-DD" (aceita virada de mês e de ano).
 */
export function addDaysToKey(dayKey: string, days: number): string {
    const [year, month, day] = dayKey.split("-").map(Number);
    return new Date(Date.UTC(year, month - 1, day + days)).toISOString().slice(0, 10);
}

/**
 * Dia da semana por extenso de um dia civil. Ex: "2026-07-22" -> "Quarta".
 */
export function getWeekdayName(dayKey: string): string {
    const [year, month, day] = dayKey.split("-").map(Number);
    return WEEKDAY_NAMES[new Date(Date.UTC(year, month - 1, day)).getUTCDay()];
}

/**
 * Início (00:00:00) ou fim (23:59:59.999) de um dia civil de SP, em ISO UTC.
 */
export function getDayBoundIso(dayKey: string, bound: "start" | "end"): string {
    const time = bound === "start" ? "00:00:00.000" : "23:59:59.999";
    return new Date(`${dayKey}T${time}${SAO_PAULO_OFFSET}`).toISOString();
}