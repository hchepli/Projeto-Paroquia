import { describe, expect, it } from "vitest";
import {
  ApiAlbum,
  ApiAlbumDetail,
  FALLBACK_ALBUM_IMAGE,
  toAlbumDetail,
  toAlbumList,
} from "@/services/albumMappers";

const album: ApiAlbum = {
  id: 1,
  slug: "festa",
  title: "Festa",
  photoCount: 2,
  coverUrl: "https://res.cloudinary.com/x/capa.jpg",
};

const detail: ApiAlbumDetail = {
  id: 1,
  slug: "festa",
  title: "Festa",
  description: null,
  event: null,
  photos: [
    { id: 10, url: "https://res.cloudinary.com/x/1.jpg", isCover: false },
    { id: 11, url: "https://res.cloudinary.com/x/2.jpg", isCover: true },
  ],
};

describe("toAlbumList", () => {
  it("usa a capa que veio da API", () => {
    expect(toAlbumList([album])[0].coverUrl).toBe(album.coverUrl);
  });

  it("usa a imagem padrão quando não há capa", () => {
    expect(toAlbumList([{ ...album, coverUrl: null }])[0].coverUrl).toBe(FALLBACK_ALBUM_IMAGE);
  });

  it("esconde álbum sem fotos e mantém a ordem dos demais", () => {
    const items = toAlbumList([
      { ...album, id: 1 },
      { ...album, id: 2, photoCount: 0, coverUrl: null },
      { ...album, id: 3 },
    ]);
    expect(items.map((item) => item.id)).toEqual([1, 3]);
  });
});

describe("toAlbumDetail", () => {
  it("mantém a ordem das fotos e escolhe a capa marcada", () => {
    const result = toAlbumDetail(detail);
    expect(result.photos.map((photo) => photo.id)).toEqual([10, 11]);
    expect(result.coverUrl).toBe("https://res.cloudinary.com/x/2.jpg");
    expect(result.description).toBe("");
  });

  it("sem capa marcada, usa a primeira foto", () => {
    const photos = detail.photos.map((photo) => ({ ...photo, isCover: false }));
    expect(toAlbumDetail({ ...detail, photos }).coverUrl).toBe("https://res.cloudinary.com/x/1.jpg");
  });

  it("álbum sem fotos não tem capa", () => {
    expect(toAlbumDetail({ ...detail, photos: [] }).coverUrl).toBeNull();
  });

  it("leva nome e slug do evento vinculado", () => {
    const event = { id: 3, name: "Festa Junina", slug: "festa-junina" };
    expect(toAlbumDetail({ ...detail, event }).event).toEqual({
      name: "Festa Junina",
      slug: "festa-junina",
    });
  });

  it("álbum avulso fica sem evento", () => {
    expect(toAlbumDetail(detail).event).toBeNull();
  });
});
