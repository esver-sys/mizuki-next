import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell, SkillCard } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { skillsData } from "@/data/skills";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.skills),
  description = i18n(I18nKey.skillsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/skills/" } };

export default function SkillsPage() {
  if (!siteConfig.featurePages.skills) notFound();
  const labels = {
    frontend: i18n(I18nKey.skillsFrontend),
    backend: i18n(I18nKey.skillsBackend),
    database: i18n(I18nKey.skillsDatabase),
    tools: i18n(I18nKey.skillsTools),
    other: i18n(I18nKey.skillsOther),
  };
  const categories = [...new Set(skillsData.map((skill) => skill.category))];
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.friendsFilterAll),
      icon: "material-symbols:apps",
      count: skillsData.length,
    },
    ...categories.map((category) => ({
      value: category,
      label: labels[category],
      icon: `material-symbols:${category === "frontend" ? "web" : category === "backend" ? "dns" : category === "database" ? "storage" : category === "tools" ? "build" : "widgets"}`,
      count: skillsData.filter((skill) => skill.category === category).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={skillsData.map((skill) => [skill.category])}
          className="feature-grid two"
          emptyText="No matching skills"
        >
          {skillsData.map((skill) => (
            <SkillCard skill={skill} key={skill.id} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
