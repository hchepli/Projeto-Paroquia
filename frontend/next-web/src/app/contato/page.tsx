import Container from "@/components/layout/Container";
import { PatternedPanel } from "@/components/ui/layout/PaternedPanel";
import { NewsletterForm } from "@/components/ui/form/NewsletterForm";
import ContactHighlightCard from "@/components/ui/cards/ContactHighlightCard";
import ContactActionCard from "@/components/ui/cards/ContactActionCard";
import Button from "@/components/ui/buttons/Button";
import { ContactForm } from "@/components/ui/form/ContactForm";
import { PARISH, WHATSAPP_LINKS } from "@/constants/parish";

const HIGHLIGHTS = [
  { id: "visita", title: "Quer fazer uma visita?", description: PARISH.address, href: PARISH.mapsHref },
  { id: "telefone", title: "Nosso telefone para contato", description: PARISH.phone, href: PARISH.phoneHref },
  { id: "email", title: "Você pode mandar email aqui", description: PARISH.email, href: `mailto:${PARISH.email}` },
  { id: "horario", title: "Estamos abertos às", description: PARISH.officeHours, href: "/contato" },
];

const ACTIONS = [
  {
    id: "voluntario",
    title: "Seja um Voluntário!",
    description:
      "Coloque seus dons em prática e ajude a construir nossa comunidade. Descubra onde você pode servir.",
    buttonLabel: "Quero ser",
    href: "/pastorais",
  },
  {
    id: "doacao",
    title: "Faça sua Doação!",
    description:
      "Sua generosidade mantém nossa missão viva. Contribua com alegria e ajude nossa comunidade a crescer.",
    buttonLabel: "Fazer doação",
    href: WHATSAPP_LINKS.donation,
  },
];

export default function Contato() {
  return (
    <Container className="w-full min-h-screen mt-20">
      <div className="diagnostico flex flex-col lg:flex-row justify-between items-start w-full py-10 md:py-20 gap-12 lg:gap-6">
        <div className="flex w-full lg:w-[45%] justify-center items-start gap-8 flex-col">
          <h3 className="text-2xl sm:text-3xl lg:text-4xl text-start font-semibold">
            Vamos conversar sobre{" "}
            <span className="text-[#701513]">a nossa paróquia</span>
          </h3>
          <p className="text-start text-black/60 w-full sm:w-[83%]">
            Envie sua mensagem, tire dúvidas ou solicite ajuda diretamente com a equipe da secretaria.
          </p>
          <div className="flex justify-center items-start flex-col">
            <h4 className="text-start text-black/60">Email:</h4>
            <p>{PARISH.email}</p>
          </div>
          <div className="flex justify-center items-start flex-col">
            <h4 className="text-start text-black/60">Telefone:</h4>
            <p>{PARISH.phone}</p>
          </div>
          <Button variant="primary" href={PARISH.whatsappHref} target="_blank" rel="noopener noreferrer">
            Falar com a Paróquia
          </Button>
        </div>

        <div className="w-full lg:w-[42%]">
          <ContactForm />
        </div>
      </div>

      <div className="grid grid-cols-1 sm:grid-cols-2 lg:grid-cols-4 gap-4 sm:gap-5 w-full py-6 lg:py-10">
        {HIGHLIGHTS.map((highlight) => (
          <ContactHighlightCard key={highlight.id} highlight={highlight} />
        ))}
      </div>

      <div className="grid grid-cols-1 md:grid-cols-2 gap-4 sm:gap-5 w-full pb-10 lg:pb-20">
        {ACTIONS.map((action) => (
          <ContactActionCard key={action.id} action={action} />
        ))}
      </div>

      <div className="w-full py-6 lg:py-10">
        <PatternedPanel className="flex-col! w-full py-16 sm:py-20 lg:py-24 px-6 sm:px-10">
          <div className="flex flex-col justify-center items-center gap-5 text-center w-full max-w-3xl mx-auto">
            <h2 className="text-3xl sm:text-4xl lg:text-5xl font-semibold leading-tight">
              Sua generosidade transforma vidas e leva esperança.
            </h2>
            <p className="text-base sm:text-lg text-black/60 leading-[1.3] w-full sm:w-[90%]">
              Contribua para a manutenção do nosso templo e ajude a criar um ambiente
              acolhedor para que todos possam celebrar a fé com dignidade.
            </p>
            <NewsletterForm
              placeholder="Clique aqui para contribuir com nossas obras sociais."
              buttonLabel="Contribuir"
              className="w-full"
              href={WHATSAPP_LINKS.donation}
            />
          </div>
        </PatternedPanel>
      </div>
    </Container>
  );
}