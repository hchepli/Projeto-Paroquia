import Link from "next/link";
import { ImageOff, Images } from "lucide-react";
import { EventAlbumItem, EventStatus } from "@/types/event/eventListItem";

interface EventAlbumsProps {
  albums: EventAlbumItem[];
  status: EventStatus;
}

// As fotos de cada álbum ficam na galeria; aqui só mostramos o caminho até elas.
export default function EventAlbums({ albums, status }: EventAlbumsProps) {
  if (albums.length === 0) {
    return (
      <div className="flex flex-col items-center justify-center gap-2 rounded-2xl border border-dashed border-gray-300 bg-gray-50 py-12 text-center">
        <ImageOff size={28} className="text-black/30" />
        <p className="text-black/50 text-sm lg:text-base">
          {status === "future"
            ? "As fotos deste evento serão publicadas aqui assim que ele acontecer."
            : "Ainda não há fotos disponíveis para este evento."}
        </p>
      </div>
    );
  }

  return (
    <div className="flex flex-col gap-4">
      <div className="flex items-center gap-2 text-black/80">
        <Images size={20} />
        <h3 className="text-lg lg:text-xl font-semibold">Fotos do evento</h3>
      </div>

      <ul className="flex flex-col gap-3">
        {albums.map((album) => (
          <li key={album.id}>
            <Link
              href={`/galeria/${album.slug}`}
              className="flex items-center justify-between gap-3 rounded-xl border border-gray-200 px-5 py-4 text-black hover:border-[#701513] transition-colors"
            >
              <span className="font-medium">{album.title}</span>
              <span className="text-sm text-[#701513] underline">Ver fotos</span>
            </Link>
          </li>
        ))}
      </ul>
    </div>
  );
}