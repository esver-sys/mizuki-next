"use client";

import { Fancybox } from "@fancyapps/ui";
import { useEffect, useState } from "react";
import type { Photo } from "@/types/album";
import { PasswordPrompt } from "./EncryptedContent";

export function ProtectedAlbumGallery({ endpoint }: { endpoint: string }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  useEffect(() => {
    if (!photos) return;
    Fancybox.bind("[data-fancybox]", {});
    return () => Fancybox.unbind("[data-fancybox]");
  }, [photos]);
  if (!photos)
    return (
      <PasswordPrompt
        endpoint={endpoint}
        onUnlock={(payload) => {
          if (
            !payload ||
            typeof payload !== "object" ||
            !Array.isArray((payload as { photos?: unknown }).photos)
          )
            return false;
          setPhotos((payload as { photos: Photo[] }).photos);
          return true;
        }}
      />
    );
  return (
    <div className="gallery-masonry">
      {photos.map((photo) => (
        <a
          className="gallery-masonry-item"
          href={photo.src}
          data-fancybox="protected-album"
          data-caption={photo.alt || photo.title || ""}
          key={photo.id || photo.src}
        >
          <img
            src={photo.thumbnail || photo.src}
            alt={photo.alt || photo.title || ""}
            loading="lazy"
          />
        </a>
      ))}
    </div>
  );
}
