import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { AlbumHero } from "@/components/features/FeatureCards";
import { ProtectedAlbumGallery } from "@/components/features/ProtectedAlbumGallery";
import { SiteImage } from "@/components/ui/SiteImage";
import { siteConfig } from "@/config";
import { getAlbum, getAlbums } from "@/lib/albums";

export async function generateStaticParams() {
  return (await getAlbums()).map((album) => ({ id: album.id }));
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ id: string }>;
}): Promise<Metadata> {
  const { id } = await params;
  const album = await getAlbum(id);
  return album
    ? {
        title: album.title,
        description: album.description || album.title,
        alternates: { canonical: `/albums/${album.id}/` },
        openGraph: { title: album.title, description: album.description, images: [album.cover] },
      }
    : {};
}

export default async function AlbumPage({ params }: { params: Promise<{ id: string }> }) {
  if (!siteConfig.featurePages.albums) notFound();
  const { id } = await params;
  const album = await getAlbum(id);
  if (!album) notFound();
  const gallery = (
    <div className="gallery-masonry">
      {album.photos.map((photo) => (
        <a
          className="gallery-masonry-item relative"
          href={photo.src}
          data-fancybox={`album-${album.id}`}
          data-caption={photo.alt || photo.title || ""}
          key={photo.id || photo.src}
        >
          <SiteImage
            src={photo.thumbnail || photo.src}
            alt={photo.alt || photo.title || ""}
            width={photo.width ?? 1600}
            height={photo.height ?? 1200}
            sizes="(min-width: 1024px) 33vw, 100vw"
          />
        </a>
      ))}
    </div>
  );
  return (
    <MainGrid>
      <AlbumHero album={album} />
      <section className="card-base mt-4 p-6">
        {album.protected ? (
          <ProtectedAlbumGallery endpoint={`/api/unlock/album/${encodeURIComponent(album.id)}`} />
        ) : (
          gallery
        )}
      </section>
    </MainGrid>
  );
}
