"use client";

import Container from "@/components/layout/Container";
import { NewsletterForm } from "@/components/ui/form/NewsletterForm";
import { NewsletterIntro } from "@/components/ui/layout/NewsletterIntro";
import { FormFeedback } from "@/components/ui/form/FormFeedback";
import { useFormSubmit } from "@/lib/useFormSubmit";

export default function HomeNewsletterSection() {
  const { status, onSubmit } = useFormSubmit("/api/newsletter");

  return (
    <Container className="flex justify-center items-center min-h-[95dvh]">
      <div className="flex justify-center items-center flex-col gap-3 w-full">
        <NewsletterIntro
          image="/img/hero/newsletter.png"
          imageAlt="Igreja"
          title="Se Inscreva na Nossa Newsletter"
          description="Fique por dentro de tudo o que acontece na nossa família e receba uma dose extra de fé direto no seu e-mail."
        />
        <NewsletterForm
          className="w-full sm:w-[80%] md:w-[60%] lg:w-[45%]"
          onSubmit={onSubmit}
        />
        <FormFeedback status={status} />
      </div>
    </Container>
  );
}