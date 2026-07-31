import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { AlbumCard, FeaturePageShell } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { getAlbums } from "@/lib/albums";

const title = i18n(I18nKey.albums),
  description = i18n(I18nKey.albumsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/albums/" } };

export default async function AlbumsPage() {
  if (!siteConfig.featurePages.albums) notFound();
  const albums = await getAlbums();
  const tags = [...new Set(albums.flatMap((album) => album.tags || []))].sort();
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.albumsFilterAll),
      icon: "material-symbols:apps",
      count: albums.length,
    },
    ...tags.map((tag) => ({
      value: tag,
      label: tag,
      count: albums.filter((album) => album.tags?.includes(tag)).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        {albums.length ? (
          <FilteredCollection
            tabs={tags.length ? tabs : []}
            itemFilters={albums.map((album) => album.tags || [])}
            className="feature-grid two"
            emptyText={i18n(I18nKey.albumsNoResults)}
          >
            {albums.map((album) => (
              <AlbumCard album={album} key={album.id} />
            ))}
          </FilteredCollection>
        ) : (
          <div className="feature-empty">
            <p>{i18n(I18nKey.albumsEmpty)}</p>
            <span>{i18n(I18nKey.albumsEmptyDesc)}</span>
          </div>
        )}
      </FeaturePageShell>
    </MainGrid>
  );
}
