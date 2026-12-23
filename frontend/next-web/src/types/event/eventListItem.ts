export type EventStatus = "past" | "today" | "future";

export interface EventListItem {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string | null;
  location: string;
  startDate: string; // ISO date string
  endDate: string | null;
  image: string;
  status: EventStatus;
}

export interface EventFaqItem {
  question: string;
  answer: string;
}

// Álbum vinculado ao evento. As fotos ficam na página do álbum (/galeria/[slug]).
export interface EventAlbumItem {
  id: number;
  title: string;
  slug: string;
}

// Modelo usado pela página de detalhe (/eventos/[slug]).
export interface EventDetail {
  id: number;
  slug: string;
  name: string;
  description: string;
  category: string | null;
  location: string;
  startDate: string;
  endDate: string | null;
  image: string;
  hasOwnImage: boolean; // false = está usando a imagem padrão do site
  status: EventStatus; // calculado (passado/hoje/futuro) a partir das datas
  albums: EventAlbumItem[];
  faq: EventFaqItem[];
  whatsappHref: string;
}

export interface EventListPage {
  items: EventListItem[];
  page: number;
  totalPages: number;
}