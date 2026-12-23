interface FormFeedbackProps {
  status: { state: string; message?: string };
}

export function FormFeedback({ status }: FormFeedbackProps) {
  // Sem mensagem não ocupa espaço: o layout fica igual ao de antes.
  if (!status.message) return null;

  return (
    <p
      role="status"
      className={`text-sm ${status.state === "error" ? "text-red-700" : "text-green-700"}`}
    >
      {status.message}
    </p>
  );
}

// Campo isca contra robôs: fica fora da tela e fora do teclado.
export function Honeypot() {
  return (
    <input
      type="text"
      name="website"
      tabIndex={-1}
      autoComplete="off"
      aria-hidden
      className="absolute -left-[9999px]"
    />
  );
}