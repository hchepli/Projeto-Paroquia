"use client";

import Button from "@/components/ui/buttons/Button";
import { FormFeedback, Honeypot } from "@/components/ui/form/FormFeedback";
import { useFormSubmit } from "@/lib/useFormSubmit";

const FIELD =
  "w-full rounded-lg border border-black/30 bg-white px-4 text-sm outline-none focus:border-black transition";

export function ContactForm() {
  const { status, onSubmit } = useFormSubmit("/api/contato");

  return (
    <form onSubmit={onSubmit} className="rounded-2xl p-6 sm:p-10 flex flex-col gap-6 shadow-md">
      <div className="flex flex-col gap-2 items-start">
        <label htmlFor="name" className="text-sm font-medium text-black">
          Nome <span className="text-red-500">*</span>
        </label>
        <input id="name" name="name" type="text" required minLength={2} maxLength={150} placeholder="Como eu posso te chamar?" className={`${FIELD} h-12`} />
      </div>

      <div className="flex flex-col gap-2 items-start">
        <label htmlFor="email" className="text-sm font-medium text-black">
          Email <span className="text-red-500">*</span>
        </label>
        <input id="email" name="email" type="email" required maxLength={180} placeholder="Por onde eu te respondo?" className={`${FIELD} h-12`} />
      </div>

      <div className="flex flex-col gap-2 items-start">
        <label htmlFor="message" className="text-sm font-medium text-black">
          Mensagem <span className="text-red-500">*</span>
        </label>
        <textarea id="message" name="message" required minLength={5} maxLength={2000} placeholder="Qual é o principal desafio da sua empresa hoje?" className={`${FIELD} h-36 resize-none py-3`} />
      </div>

      <Honeypot />
      <FormFeedback status={status} />

      <div className="w-full flex justify-end pt-2">
        <Button type="submit" variant="primary" icon disabled={status.state === "sending"}>
          {status.state === "sending" ? "Enviando..." : "Quero Conversar"}
        </Button>
      </div>
    </form>
  );
}