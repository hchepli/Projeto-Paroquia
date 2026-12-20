export interface Sacrament {
  id: number;
  slug: string;
  name: string;
}

export interface SacramentFaqItem {
  question: string;
  answer: string;
}

// Modelo usado pela página de detalhe (/sacramentos/[slug]).
export interface SacramentDetail extends Sacrament {
  description: string;
  requiredDocuments: string[];
  faq: SacramentFaqItem[];
  whatsappHref: string;
}
