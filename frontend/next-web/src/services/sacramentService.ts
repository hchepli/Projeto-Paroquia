import { apiGet, apiGetOrNull } from "@/lib/api";
import { contactInfoMock } from "@/data/institutional/contactInfo";
import { Sacrament, SacramentDetail, SacramentFaqItem } from "@/types/institutional/sacrament";

// Formato que a API devolve. A lista já vem ordenada por displayOrder.
interface ApiSacrament {
  id: number;
  slug: string;
  name: string;
  description: string;
  requiredDocuments: string | null;
  faq: SacramentFaqItem[] | null;
}

// O número continua fixo no código, o mesmo da página de Contato (RN011).
function buildWhatsappHref(sacramentName: string): string {
  const baseNumber = contactInfoMock.whatsappHref.split("?")[0];
  const message = `Olá! Gostaria de saber mais sobre como me preparar para o sacramento de ${sacramentName}.`;
  return `${baseNumber}?text=${encodeURIComponent(message)}`;
}

// O admin grava os documentos num campo de várias linhas: um documento por linha.
function toDocumentList(text: string | null): string[] {
  return (text ?? "")
    .split("\n")
    .map((doc) => doc.trim())
    .filter(Boolean);
}

function toSacrament(item: ApiSacrament): Sacrament {
  return { id: item.id, slug: item.slug, name: item.name };
}

function toSacramentDetail(item: ApiSacrament): SacramentDetail {
  return {
    ...toSacrament(item),
    description: item.description,
    requiredDocuments: toDocumentList(item.requiredDocuments),
    faq: item.faq ?? [],
    whatsappHref: buildWhatsappHref(item.name),
  };
}

export async function getAllSacraments(): Promise<Sacrament[]> {
  const items = await apiGet<ApiSacrament[]>("/sacraments");
  return items.map(toSacrament);
}

export async function getSacramentDetail(slug: string): Promise<SacramentDetail | null> {
  const item = await apiGetOrNull<ApiSacrament>(`/sacraments/slug/${encodeURIComponent(slug)}`);
  return item && toSacramentDetail(item);
}
