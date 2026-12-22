"use client";

import { useState } from "react";
import PhotoLightbox from "@/components/ui/layout/PhotoLightbox";
import { AlbumPhotoItem } from "@/types/institutional/albumListItem";

interface AlbumPhotoGridProps {
  photos: AlbumPhotoItem[];
  albumTitle: string;
}

export default function AlbumPhotoGrid({ photos, albumTitle }: AlbumPhotoGridProps) {
  const [activeIndex, setActiveIndex] = useState<number | null>(null);

  return (
    <>
      <div className="grid grid-cols-2 sm:grid-cols-3 lg:grid-cols-4 gap-3">
        {photos.map((photo, index) => (
          <button
            key={photo.id}
            type="button"
            onClick={() => setActiveIndex(index)}
            className="aspect-square rounded-xl overflow-hidden bg-neutral-100 shadow-sm group block w-full"
          >
            <img
              src={photo.url}
              alt={`Foto ${index + 1} de ${photos.length} do álbum ${albumTitle}`}
              loading="lazy"
              className="w-full h-full object-cover transition-transform duration-300 group-hover:scale-105"
            />
          </button>
        ))}
      </div>

      {activeIndex !== null && (
        <PhotoLightbox
          photos={photos}
          albumTitle={albumTitle}
          activeIndex={activeIndex}
          onClose={() => setActiveIndex(null)}
          onNavigate={setActiveIndex}
        />
      )}
    </>
  );
}
