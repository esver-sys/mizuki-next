"use client";

import { Fancybox } from "@fancyapps/ui";
import { useEffect, useState } from "react";
import type { Photo } from "@/types/album";
import { PasswordPrompt } from "./EncryptedContent";

const INITIAL_BATCH = 24;
const BATCH_STEP = 24;

export function ProtectedAlbumGallery({ endpoint }: { endpoint: string }) {
  const [photos, setPhotos] = useState<Photo[] | null>(null);
  const [visibleCount, setVisibleCount] = useState(INITIAL_BATCH);

  useEffect(() => {
    if (!photos || photos.length === 0) return;
    Fancybox.bind("[data-fancybox]", {});
    return () => Fancybox.unbind("[data-fancybox]");
  }, [photos, visibleCount]);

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
          setVisibleCount(INITIAL_BATCH);
          return true;
        }}
      />
    );

  if (photos.length === 0)
    return (
      <div className="feature-empty">
        <p>私密相册已解锁，当前暂无图片</p>
        <span>将图片直接放入对应的 content/albums/&lt;相册目录&gt;/ 文件夹即可自动加载。</span>
      </div>
    );

  const visiblePhotos = photos.slice(0, visibleCount);
  const remaining = photos.length - visiblePhotos.length;

  return (
    <div className="space-y-4">
      <div className="gallery-masonry">
        {visiblePhotos.map((photo) => (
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
              decoding="async"
            />
          </a>
        ))}
      </div>
      {remaining > 0 && (
        <div className="flex flex-wrap items-center justify-center gap-2 pt-2">
          <button
            type="button"
            className="btn-regular rounded-xl px-4 py-2 text-sm font-medium"
            onClick={() => setVisibleCount((count) => count + BATCH_STEP)}
          >
            加载更多（剩余 {remaining} 张）
          </button>
          <button
            type="button"
            className="btn-plain rounded-xl border border-[var(--line-divider)] px-4 py-2 text-sm"
            onClick={() => setVisibleCount(photos.length)}
          >
            展开全部 {photos.length} 张
          </button>
        </div>
      )}
    </div>
  );
}
