// Dados fixos da paróquia (RN011): o admin não gerencia. Altere só aqui.
const ADDRESS = "R. das Corujas, 200 - Petrópolis, Joinville - SC";
const WHATSAPP = "554734653214";

export const PARISH = {
  email: "psec74@diocesejoinville.com.br",
  phone: "(47) 3465-3214",
  phoneHref: "tel:+554734653214",
  whatsappHref: `https://wa.me/${WHATSAPP}`,
  address: ADDRESS,
  cep: "89230-750",
  mapsHref: `https://maps.google.com/?q=${encodeURIComponent(ADDRESS)}`,
  officeHours: "09:00 am - 18:00 pm",
  // Endereço vazio = o ícone ou botão não aparece no site.
  youtube: "",
  instagram: "",
  facebook: "",
};

export function whatsappLink(message: string): string {
  return `${PARISH.whatsappHref}?text=${encodeURIComponent(message)}`;
}

export const WHATSAPP_LINKS = {
  donation: whatsappLink("Olá! Quero saber como fazer uma doação."),
  testimony: whatsappLink("Olá! Quero contar o meu testemunho."),
  prayer: whatsappLink("Olá! Quero fazer um pedido de oração."),
};