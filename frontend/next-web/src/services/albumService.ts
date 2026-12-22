import { cache } from "react";
import { apiGet, apiGetOrNull } from "@/lib/api";
import { AlbumDetail, AlbumListItem } from "@/types/institutional/albumListItem";
import { ApiAlbum, ApiAlbumDetail, toAlbumDetail, toAlbumList } from "@/services/albumMappers";

export async function getAllAlbums(): Promise<AlbumListItem[]> {
  return toAlbumList(await apiGet<ApiAlbum[]>("/albums"));
}

// `cache` evita chamar a API duas vezes na mesma visita (generateMetadata + página).
export const getAlbumDetail = cache(async (slug: string): Promise<AlbumDetail | null> => {
  const item = await apiGetOrNull<ApiAlbumDetail>(`/albums/slug/${encodeURIComponent(slug)}`);
  return item && toAlbumDetail(item);
});
