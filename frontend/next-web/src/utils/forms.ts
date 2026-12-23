// Mesmas regras da API (contact-messages e newsletter-subscribers).
// Usado no formulário e no servidor do site.
const EMAIL_PATTERN = /^[^\s@<>]+@[^\s@<>]+\.[^\s@<>]{2,}$/;

export type FormValidation<T> = { ok: true; data: T } | { ok: false; message: string };

function field(input: unknown, name: string): string {
  if (typeof input !== "object" || input === null) return "";
  const value = (input as Record<string, unknown>)[name];
  return typeof value === "string" ? value.trim() : "";
}

function isEmail(value: string): boolean {
  return value.length <= 180 && EMAIL_PATTERN.test(value);
}

export function validateContact(
  input: unknown,
): FormValidation<{ name: string; email: string; message: string }> {
  const name = field(input, "name");
  const email = field(input, "email").toLowerCase();
  const message = field(input, "message");

  if (name.length < 2 || name.length > 150 || /[<>]/.test(name)) {
    return { ok: false, message: "Informe o seu nome (de 2 a 150 letras, sem os sinais < e >)." };
  }
  if (!isEmail(email)) return { ok: false, message: "Informe um e-mail válido." };
  if (message.length < 5 || message.length > 2000) {
    return { ok: false, message: "Escreva a sua mensagem (de 5 a 2000 letras)." };
  }
  return { ok: true, data: { name, email, message } };
}

export function validateNewsletter(input: unknown): FormValidation<{ email: string }> {
  const email = field(input, "email").toLowerCase();
  return isEmail(email)
    ? { ok: true, data: { email } }
    : { ok: false, message: "Informe um e-mail válido." };
}