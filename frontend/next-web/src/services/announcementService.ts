import { apiGet, apiGetOrNull } from "@/lib/api";
import { Announcement, AnnouncementDetail } from "@/types/event/announcement";

// Formato que a API devolve. Só vêm comunicados publicados.
interface ApiAnnouncement {
  id: number;
  slug: string;
  title: string;
  imageUrl: string | null;
  createdAt: string;
  category: { name: string } | null;
}

const LIMIT = 100; // máximo que a API aceita por página

function toAnnouncement(item: ApiAnnouncement): Announcement {
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    category: item.category?.name ?? "Comunicado",
    image: item.imageUrl,
    publishedAt: item.createdAt,
  };
}

// Do mais recente para o mais antigo.
export async function getAnnouncements(): Promise<Announcement[]> {
  const page = await apiGet<{ data: ApiAnnouncement[] }>(`/announcements?limit=${LIMIT}`);
  return page.data.map(toAnnouncement);
}

export async function getAnnouncementDetail(slug: string): Promise<AnnouncementDetail | null> {
  const item = await apiGetOrNull<ApiAnnouncement & { content: string }>(
    `/announcements/slug/${encodeURIComponent(slug)}`,
  );
  return item && { ...toAnnouncement(item), content: item.content };
}
