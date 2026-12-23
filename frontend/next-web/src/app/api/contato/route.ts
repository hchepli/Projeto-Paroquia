import { createPublicFormHandler } from "@/lib/publicForm";
import { validateContact } from "@/utils/forms";

export const POST = createPublicFormHandler({
  apiPath: "/contact-messages",
  validate: validateContact,
  success: "Mensagem recebida. A secretaria vai responder pelo e-mail informado.",
});