"use client";

import { FormEvent, useState } from "react";

type Status = { state: "idle" | "sending" } | { state: "sent" | "error"; message: string };

// Envia os campos do <form> como JSON e guarda a resposta para mostrar na tela.
export function useFormSubmit(url: string) {
  const [status, setStatus] = useState<Status>({ state: "idle" });

  async function onSubmit(event: FormEvent<HTMLFormElement>) {
    event.preventDefault();
    const form = event.currentTarget;
    setStatus({ state: "sending" });

    try {
      const response = await fetch(url, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(Object.fromEntries(new FormData(form))),
      });
      const { message } = await response.json();
      if (response.ok) form.reset();
      setStatus({ state: response.ok ? "sent" : "error", message });
    } catch {
      setStatus({ state: "error", message: "Sem conexão. Confira a internet e tente de novo." });
    }
  }

  return { status, onSubmit };
}