import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { FeaturePageShell, ProjectCard } from "@/components/features/FeatureCards";
import { FilteredCollection } from "@/components/features/FilteredCollection";
import { siteConfig } from "@/config";
import { projectsData } from "@/data/projects";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";

const title = i18n(I18nKey.projects),
  description = i18n(I18nKey.projectsSubtitle);
export const metadata: Metadata = { title, description, alternates: { canonical: "/projects/" } };

export default function ProjectsPage() {
  if (!siteConfig.featurePages.projects) notFound();
  const labels = {
    web: i18n(I18nKey.projectsWeb),
    mobile: i18n(I18nKey.projectsMobile),
    desktop: i18n(I18nKey.projectsDesktop),
    other: i18n(I18nKey.projectsOther),
  };
  const categories = [...new Set(projectsData.map((project) => project.category))];
  const tabs = [
    {
      value: "all",
      label: i18n(I18nKey.projectsAll),
      icon: "material-symbols:apps",
      count: projectsData.length,
    },
    ...categories.map((category) => ({
      value: category,
      label: labels[category],
      icon: `material-symbols:${category === "web" ? "language" : category === "mobile" ? "smartphone" : category === "desktop" ? "desktop-windows" : "widgets"}`,
      count: projectsData.filter((project) => project.category === category).length,
    })),
  ];
  return (
    <MainGrid>
      <FeaturePageShell title={title} subtitle={description}>
        <FilteredCollection
          tabs={tabs}
          itemFilters={projectsData.map((project) => [project.category])}
          className="feature-grid two"
          emptyText="No matching projects"
        >
          {projectsData.map((project) => (
            <ProjectCard project={project} key={project.id} />
          ))}
        </FilteredCollection>
      </FeaturePageShell>
    </MainGrid>
  );
}
