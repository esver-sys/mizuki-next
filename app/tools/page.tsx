import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell, ToolCard } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { toolsData } from "@/data/tools";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.tools),
  description = i18n(I18nKey.toolsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/tools/" } };

export default function ToolsPage() {
  if (!siteConfig.featurePages.tools) notFound();
  const keys = {
    utility: I18nKey.toolsCategoryUtility,
    converter: I18nKey.toolsCategoryConverter,
    text: I18nKey.toolsCategoryText,
    dev: I18nKey.toolsCategoryDev,
    other: I18nKey.toolsCategoryOther,
  };
  const icons = {
    utility: "bolt",
    converter: "swap-horiz",
    text: "match-case",
    dev: "terminal",
    other: "widgets",
  };
  const categories = [...new Set(toolsData.map((tool) => tool.category))];
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.friendsFilterAll),
      icon: "material-symbols:apps",
      count: toolsData.length,
    },
    ...categories.map((category) => ({
      value: category,
      label: i18n(keys[category]),
      icon: `material-symbols:${icons[category]}`,
      count: toolsData.filter((tool) => tool.category === category).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={toolsData.map((tool) => [tool.category])}
          itemSearch={toolsData.map(
            (tool) => `${tool.name} ${tool.description} ${tool.tags?.join(" ") ?? ""}`
          )}
          className="feature-grid two"
          emptyText={i18n(I18nKey.toolsNoResults)}
          searchPlaceholder={i18n(I18nKey.toolsSearchPlaceholder)}
        >
          {toolsData.map((tool, index) => (
            <ToolCard tool={tool} key={tool.id} index={index} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
