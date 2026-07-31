import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { AnimeCard, FeaturePageShell } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { getConfiguredAnimeList } from "@/lib/anime";

const title = i18n(I18nKey.anime),
  description = i18n(I18nKey.animeSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/anime/" } };

export default async function AnimePage() {
  if (!siteConfig.featurePages.anime) notFound();
  const animeList = await getConfiguredAnimeList();
  const status = [
    { value: "all", label: i18n(I18nKey.animeFilterAll), icon: "material-symbols:apps" },
    { value: "watching", label: i18n(I18nKey.animeStatusWatching) },
    { value: "planned", label: i18n(I18nKey.animeStatusPlanned) },
    { value: "completed", label: i18n(I18nKey.animeStatusCompleted) },
    { value: "onhold", label: i18n(I18nKey.animeStatusOnHold) },
    { value: "dropped", label: i18n(I18nKey.animeStatusDropped) },
  ];
  const tabs = status.map((tab) => ({
    ...tab,
    count:
      tab.value === "all"
        ? animeList.length
        : animeList.filter((anime) => anime.status === tab.value).length,
  }));
  return (
    <MainGrid>
      <FeaturePageShell title={i18n(I18nKey.animeTitle)} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={animeList.map((anime) => [anime.status])}
          className="anime-grid"
          emptyText={i18n(I18nKey.animeEmpty)}
        >
          {animeList.map((anime) => (
            <AnimeCard anime={anime} key={anime.title} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
