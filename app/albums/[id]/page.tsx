import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { AlbumHero } from "@/components/features/FeatureCards";
import { EncryptedContent } from "@/components/features/EncryptedContent";
import { siteConfig } from "@/config";
import { encryptContent } from "@/lib/encryption";
import { getAlbum, getAlbums } from "@/lib/albums";

export async function generateStaticParams() {
  return (await getAlbums()).map((album) => ({ id: album.id }));
}
export async function generateMetadata({ params }: { params: { id: string } }): Promise<Metadata> {
  const album = await getAlbum(params.id);
  return album
    ? {
        title: album.title,
        description: album.description || album.title,
        alternates: { canonical: `/albums/${album.id}/` },
        openGraph: { title: album.title, description: album.description, images: [album.cover] },
      }
    : {};
}

function escapeHtml(value: string) {
  return value.replace(
    /[&<>"']/g,
    (character) =>
      ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" })[character] ||
      character
  );
}

export default async function AlbumPage({ params }: { params: { id: string } }) {
  if (!siteConfig.featurePages.albums) notFound();
  const album = await getAlbum(params.id);
  if (!album) notFound();
  const gallery = (
    <div className="gallery-masonry">
      {album.photos.map((photo) => (
        <a
          className="gallery-masonry-item"
          href={photo.src}
          data-fancybox={`album-${album.id}`}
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
  let payload = "";
  if (album.password) {
    const html = `<div class="gallery-masonry">${album.photos.map((photo) => `<a class="gallery-masonry-item" href="${escapeHtml(photo.src)}" data-fancybox="album-${escapeHtml(album.id)}" data-caption="${escapeHtml(photo.alt || photo.title || "")}"><img src="${escapeHtml(photo.thumbnail || photo.src)}" alt="${escapeHtml(photo.alt || photo.title || "")}" loading="lazy" /></a>`).join("")}</div>`;
    payload = encryptContent(html, album.password);
  }
  return (
    <MainGrid>
      <AlbumHero album={album} />
      <section className="card-base mt-4 p-6">
        {album.password ? (
          <EncryptedContent payload={payload} hint={album.passwordHint} />
        ) : (
          gallery
        )}
      </section>
    </MainGrid>
  );
}
