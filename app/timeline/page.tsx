import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell, TimelineCard } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { timelineData } from "@/data/timeline";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.timeline),
  description = i18n(I18nKey.timelineSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/timeline/" } };

export default function TimelinePage() {
  if (!siteConfig.featurePages.timeline) notFound();
  const types = ["education", "work", "project", "achievement"] as const;
  const labels = {
    education: i18n(I18nKey.timelineEducation),
    work: i18n(I18nKey.timelineWork),
    project: i18n(I18nKey.timelineProject),
    achievement: i18n(I18nKey.timelineAchievement),
  };
  const icons = { education: "school", work: "work", project: "code", achievement: "emoji-events" };
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.friendsFilterAll),
      icon: "material-symbols:apps",
      count: timelineData.length,
    },
    ...types.map((type) => ({
      value: type,
      label: labels[type],
      icon: `material-symbols:${icons[type]}`,
      count: timelineData.filter((item) => item.type === type).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={timelineData.map((item) => [item.type])}
          className="timeline-list"
          emptyText="No matching items"
        >
          {timelineData.map((item) => (
            <TimelineCard item={item} key={item.id} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
