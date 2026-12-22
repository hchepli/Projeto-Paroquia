export interface AlbumListItem {
  id: number;
  slug: string;
  title: string;
  coverUrl: string;
  photoCount: number;
}

export interface AlbumPhotoItem {
  id: number;
  url: string;
}

// Modelo usado pela página de detalhe (/galeria/[slug]).
export interface AlbumDetail {
  id: number;
  slug: string;
  title: string;
  description: string;
  event: { name: string; slug: string } | null;
  coverUrl: string | null; // só para a prévia de compartilhamento
  photos: AlbumPhotoItem[];
}
