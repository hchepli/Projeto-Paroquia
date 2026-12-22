import type { Metadata } from "next";
import Link from "next/link";
import { notFound } from "next/navigation";
import { connection } from "next/server";
import { CalendarDays, ChevronLeft, Images } from "lucide-react";
import Container from "@/components/layout/Container";
import AlbumPhotoGrid from "@/components/ui/layout/AlbumPhotoGrid";
import { getAlbumDetail } from "@/services/albumService";

interface AlbumDetailPageProps {
  params: Promise<{ slug: string }>;
}

const SITE_NAME = "Paróquia Divino Espírito Santo";
const DESCRIPTION_MAX = 160;

export async function generateMetadata({ params }: AlbumDetailPageProps): Promise<Metadata> {
  const { slug } = await params;
  // Fora do try, para o catch não engolir o aviso do Next durante o build.
  await connection();

  try {
    const album = await getAlbumDetail(slug);
    if (!album) return { title: `Álbum não encontrado | ${SITE_NAME}` };

    const title = `${album.title} | ${SITE_NAME}`;
    const description =
      album.description.slice(0, DESCRIPTION_MAX) || `Fotos da ${SITE_NAME}.`;

    return {
      title,
      description,
      openGraph: {
        title,
        description,
        type: "website",
        ...(album.coverUrl?.startsWith("http") && { images: [album.coverUrl] }),
      },
    };
  } catch (error) {
    console.error("Falha ao montar os metadados do álbum:", error);
    return { title: `Galeria | ${SITE_NAME}` };
  }
}

export default async function AlbumDetailPage({ params }: AlbumDetailPageProps) {
  const { slug } = await params;
  const album = await getAlbumDetail(slug);
  if (!album) notFound();

  return (
    <Container className="w-full min-h-screen mt-20 pt-20 pb-20">
      <Link
        href="/galeria"
        className="inline-flex items-center gap-1 text-sm text-black/60 hover:text-black transition-colors mb-6"
      >
        <ChevronLeft size={16} />
        Voltar para Galeria
      </Link>

      <div className="flex flex-col gap-8">
        <div className="flex flex-col gap-1 pb-2">
          <div className="flex items-center gap-2 border-b-2 border-[#701513] pb-1">
            <Images size={28} className="text-black shrink-0" />
            <h1 className="text-xl sm:text-2xl lg:text-3xl tracking-wide font-semibold text-black">
              {album.title}
            </h1>
          </div>
          {album.description && (
            <p className="text-black/60 text-base sm:text-lg whitespace-pre-line">
              {album.description}
            </p>
          )}
          {album.event && (
            <Link
              href={`/eventos/${album.event.slug}`}
              className="inline-flex items-center gap-2 w-fit text-[#701513] underline underline-offset-2"
            >
              <CalendarDays size={16} />
              Ver o evento: {album.event.name}
            </Link>
          )}
        </div>

        {album.photos.length === 0 ? (
          <p className="text-black/60">Ainda não há fotos neste álbum.</p>
        ) : (
          <AlbumPhotoGrid photos={album.photos} albumTitle={album.title} />
        )}
      </div>
    </Container>
  );
}
