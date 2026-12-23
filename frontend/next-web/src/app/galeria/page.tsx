import { Suspense } from "react";
import { Images } from "lucide-react";
import Container from "@/components/layout/Container";
import AlbumCard from "@/components/ui/cards/AlbumCard";
import { AlbumGridSkeleton } from "@/components/ui/skeletons/AlbumGridSkeleton";
import { getAllAlbums } from "@/services/albumService";

export default function Galeria() {
  return (
    <Container className="w-full min-h-screen my-20 pt-20">
      <div className="flex flex-col gap-1 pb-10">
        <div className="flex items-center gap-2 border-b-2 border-[#701513] pb-1">
          <Images size={28} className="text-black shrink-0" />
          <h2 className="text-xl sm:text-2xl lg:text-3xl tracking-wide font-semibold text-black">
            Nossa Comunidade em Imagens
          </h2>
        </div>
        <p className="text-black/60 text-base sm:text-lg">
          Momentos de fé, união e celebração que marcam a nossa história.
        </p>
      </div>

      <Suspense fallback={<AlbumGridSkeleton />}>
        <AlbumsContent />
      </Suspense>
    </Container>
  );
}

async function AlbumsContent() {
  const albums = await getAllAlbums();

  if (albums.length === 0) {
    return <p className="text-black/60 pb-20">Ainda não há álbuns com fotos publicadas.</p>;
  }

  return (
    <div className="columns-1 sm:columns-2 lg:columns-3 gap-5">
      {albums.map((album) => (
        <AlbumCard key={album.id} {...album} />
      ))}
    </div>
  );
}
