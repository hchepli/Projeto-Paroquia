import { getDayKey } from "@/utils/date";

// Mesmas regras da API (CreateAttendanceConfirmationDto). Usado no formulário e no servidor do site.
const NAME_MIN = 2;
const NAME_MAX = 150;
const CONTACT_MAX = 150;
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;
const PHONE_CHARS = /^[\d\s()+\-.]+$/;

export const PRESENCE_ERRORS = {
  name: "Informe o seu nome (de 2 a 150 letras, sem os sinais < e >).",
  contact: "Informe um e-mail válido ou um telefone com DDD.",
  event: "Evento inválido. Recarregue a página e tente de novo.",
};

export interface PresenceData {
  name: string;
  contact: string;
  eventId: number;
}

export type PresenceValidation =
  | { ok: true; data: PresenceData }
  | { ok: false; message: string };

// E-mail em minúsculas; telefone só com dígitos, sem o +55.
export function normalizeContact(raw: string): string {
  const value = raw.trim();
  if (value.includes("@")) return value.toLowerCase();
  if (!PHONE_CHARS.test(value)) return value;

  const digits = value.replace(/\D/g, "");
  const hasCountryCode = (digits.length === 12 || digits.length === 13) && digits.startsWith("55");
  return hasCountryCode ? digits.slice(2) : digits;
}

export function validatePresence(input: unknown): PresenceValidation {
  const body = (typeof input === "object" && input !== null ? input : {}) as Record<string, unknown>;

  const name = typeof body.name === "string" ? body.name.trim().replace(/\s+/g, " ") : "";
  if (name.length < NAME_MIN || name.length > NAME_MAX || /[<>]/.test(name)) {
    return { ok: false, message: PRESENCE_ERRORS.name };
  }

  const contact = typeof body.contact === "string" ? normalizeContact(body.contact) : "";
  const isContact = EMAIL_PATTERN.test(contact) || /^\d{10,11}$/.test(contact);
  if (contact.length > CONTACT_MAX || !isContact) {
    return { ok: false, message: PRESENCE_ERRORS.contact };
  }

  const { eventId } = body;
  if (typeof eventId !== "number" || !Number.isSafeInteger(eventId) || eventId < 1) {
    return { ok: false, message: PRESENCE_ERRORS.event };
  }

  return { ok: true, data: { name, contact, eventId } };
}

// Sem formulário quando o dia do evento já passou ou o horário de término já venceu.
export function isRegistrationOpen(
  startDate: string,
  endDate: string | null,
  now: Date = new Date(),
): boolean {
  if (endDate && new Date(endDate).getTime() < now.getTime()) return false;
  return getDayKey(endDate ?? startDate) >= getDayKey(now);
}