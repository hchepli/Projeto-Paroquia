"use client";

import { FormEvent, useState } from "react";
import Button from "@/components/ui/buttons/Button";
import { contactInfoMock } from "@/data/institutional/contactInfo";
import { validatePresence } from "@/utils/presence";

interface PresenceFormProps {
  eventId: number;
}

const FAILURE = "Não foi possível registrar agora. Tente de novo em alguns minutos.";

const INPUT_CLASS =
  "w-full h-12 rounded-lg border border-black/30 bg-white px-4 text-sm outline-none focus:border-[#701513] transition";

export default function PresenceForm({ eventId }: PresenceFormProps) {
  const [sending, setSending] = useState(false);
  const [error, setError] = useState("");
  const [success, setSuccess] = useState("");

  async function handleSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = new FormData(event.currentTarget);

    const validation = validatePresence({
      name: form.get("name"),
      contact: form.get("contact"),
      eventId,
    });
    if (!validation.ok) {
      setError(validation.message);
      return;
    }

    setError("");
    setSending(true);
    try {
      const response = await fetch("/api/presenca", {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(validation.data),
      });
      const result: { message?: string } = await response.json();
      if (response.ok) setSuccess(result.message ?? "Presença registrada.");
      else setError(result.message ?? FAILURE);
    } catch {
      setError(FAILURE);
    } finally {
      setSending(false);
    }
  }

  if (success) {
    return (
      <p role="status" className="rounded-lg bg-[#701513]/10 p-4 text-sm text-[#701513]">
        {success}
      </p>
    );
  }

  return (
    <form onSubmit={handleSubmit} noValidate className="flex flex-col gap-4">
      <h2 className="text-lg font-semibold text-black">Garantir Presença</h2>

      <label className="flex flex-col gap-2 text-sm font-medium text-black">
        Nome
        <input
          type="text"
          name="name"
          autoComplete="name"
          maxLength={150}
          required
          className={INPUT_CLASS}
        />
      </label>

      <label className="flex flex-col gap-2 text-sm font-medium text-black">
        E-mail ou telefone com DDD
        <input type="text" name="contact" maxLength={150} required className={INPUT_CLASS} />
      </label>

      <div className="text-xs leading-relaxed text-black/60">
        <p>Usamos seu nome e contato só para organizar este evento. Isso não reserva lugar.</p>
        <details className="mt-1">
          <summary className="cursor-pointer underline">Saiba mais</summary>
          <p className="mt-1">
            Também registramos o endereço IP, para evitar abusos. Só a equipe autorizada da
            paróquia vê seu nome e contato. Para pedir a exclusão, fale com a secretaria pelo
            e-mail <span className="break-all">{contactInfoMock.email}</span> ou pelo telefone{" "}
            {contactInfoMock.phone}.
          </p>
        </details>
      </div>

      {error && (
        <p role="alert" className="text-sm text-red-700">
          {error}
        </p>
      )}

      <Button type="submit" variant="primary" className="w-full" disabled={sending}>
        {sending ? "Enviando..." : "Garantir Presença"}
      </Button>
    </form>
  );
}