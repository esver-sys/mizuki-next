import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { AIToolCard, FeaturePageShell } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { aiToolsData } from "@/data/ai-tools";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.aiTools),
  description = i18n(I18nKey.aiToolsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/ai-tools/" } };

export default function AiToolsPage() {
  if (!siteConfig.featurePages.aiTools) notFound();
  const keys = {
    chat: I18nKey.aiToolsCategoryChat,
    coding: I18nKey.aiToolsCategoryCoding,
    image: I18nKey.aiToolsCategoryImage,
    audio: I18nKey.aiToolsCategoryAudio,
    video: I18nKey.aiToolsCategoryVideo,
    writing: I18nKey.aiToolsCategoryWriting,
    search: I18nKey.aiToolsCategorySearch,
    other: I18nKey.aiToolsCategoryOther,
  };
  const icons = {
    chat: "forum",
    coding: "code",
    image: "image",
    audio: "graphic-eq",
    video: "movie",
    writing: "edit-note",
    search: "search",
    other: "widgets",
  };
  const categories = [...new Set(aiToolsData.map((tool) => tool.category))];
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.friendsFilterAll),
      icon: "material-symbols:apps",
      count: aiToolsData.length,
    },
    ...categories.map((category) => ({
      value: category,
      label: i18n(keys[category]),
      icon: `material-symbols:${icons[category]}`,
      count: aiToolsData.filter((tool) => tool.category === category).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={aiToolsData.map((tool) => [tool.category])}
          className="feature-grid two"
          emptyText={i18n(I18nKey.aiToolsNoResults)}
        >
          {aiToolsData.map((tool) => (
            <AIToolCard tool={tool} key={tool.id} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
