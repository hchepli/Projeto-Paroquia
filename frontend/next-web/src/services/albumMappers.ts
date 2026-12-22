import { AlbumDetail, AlbumListItem } from "@/types/institutional/albumListItem";

export const FALLBACK_ALBUM_IMAGE = "/img/hero/eventos-img.png";

// Formato de GET /albums.
export interface ApiAlbum {
  id: number;
  slug: string;
  title: string;
  photoCount: number;
  coverUrl: string | null;
}

// Formato de GET /albums/slug/:slug. `event` vem null se não houver ou se estiver cancelado.
export interface ApiAlbumDetail {
  id: number;
  slug: string;
  title: string;
  description: string | null;
  event: { id: number; name: string; slug: string } | null;
  photos: { id: number; url: string; isCover: boolean }[];
}

// Álbum sem foto não tem o que mostrar, então fica fora da lista.
export function toAlbumList(items: ApiAlbum[]): AlbumListItem[] {
  return items
    .filter((item) => item.photoCount > 0)
    .map((item) => ({
      id: item.id,
      slug: item.slug,
      title: item.title,
      photoCount: item.photoCount,
      coverUrl: item.coverUrl ?? FALLBACK_ALBUM_IMAGE,
    }));
}

export function toAlbumDetail(item: ApiAlbumDetail): AlbumDetail {
  const cover = item.photos.find((photo) => photo.isCover) ?? item.photos[0];
  return {
    id: item.id,
    slug: item.slug,
    title: item.title,
    description: item.description ?? "",
    event: item.event ? { name: item.event.name, slug: item.event.slug } : null,
    coverUrl: cover?.url ?? null,
    photos: item.photos.map(({ id, url }) => ({ id, url })),
  };
}
