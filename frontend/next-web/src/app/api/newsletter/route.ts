import { createPublicFormHandler } from "@/lib/publicForm";
import { validateNewsletter } from "@/utils/forms";

export const POST = createPublicFormHandler({
  apiPath: "/newsletter-subscribers",
  validate: validateNewsletter,
  success: "Pronto! O seu e-mail foi cadastrado.",
});