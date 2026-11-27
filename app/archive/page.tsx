import type { Metadata } from "next";
import Link from "next/link";
import { MainGrid } from "@/components/shell/MainGrid";
import { CategoryBar } from "@/components/features/PostList";
import { getAllPosts } from "@/lib/content";

export const metadata: Metadata = {
  title: "Archive",
  description: "Browse every published post by year, category, and tag.",
  alternates: { canonical: "/archive/" },
};

export default async function ArchivePage({
  searchParams,
}: {
  searchParams: Promise<{
    tag?: string | string[];
    category?: string | string[];
    uncategorized?: string;
  }>;
}) {
  const resolvedSearchParams = await searchParams;
  const selectedTags = array(resolvedSearchParams.tag),
    selectedCategories = array(resolvedSearchParams.category);
  const posts = (await getAllPosts())
    .filter(
      (post) =>
        (!selectedTags.length || post.data.tags.some((tag) => selectedTags.includes(tag))) &&
        (!selectedCategories.length || selectedCategories.includes(post.data.category)) &&
        (!resolvedSearchParams.uncategorized || !post.data.category)
    )
    .sort((a, b) => b.data.published.getTime() - a.data.published.getTime());
  const groups = posts.reduce<Record<string, typeof posts>>((result, post) => {
    const year = String(post.data.published.getFullYear());
    (result[year] ??= []).push(post);
    return result;
  }, {});
  const active = selectedCategories[0];
  return (
    <MainGrid title={active || "Archive"}>
      <CategoryBar active={active} />
      <div className="card-base px-5 py-6 sm:px-8">
        {Object.entries(groups)
          .sort(([a], [b]) => Number(b) - Number(a))
          .map(([year, entries]) => (
            <section key={year}>
              <header className="flex h-15 w-full flex-row items-center">
                <div className="text-75 w-16 shrink-0 text-right text-2xl font-bold whitespace-nowrap md:w-20">
                  {year}
                </div>
                <div className="w-10 shrink-0 md:w-12">
                  <div className="mx-auto h-3 w-3 rounded-full outline outline-2 outline-[var(--primary)]" />
                </div>
                <div className="text-50 min-w-0 flex-1">
                  {entries.length} {entries.length === 1 ? "post" : "posts"}
                </div>
              </header>
              {entries.map((post) => (
                <Link
                  key={post.slug}
                  href={post.url}
                  className="group btn-plain block h-10 w-full rounded-lg hover:text-[initial]"
                >
                  <span className="flex h-full items-center">
                    <time className="text-50 w-16 shrink-0 text-right text-sm whitespace-nowrap md:w-20">
                      {post.data.published.toISOString().slice(5, 10)}
                    </time>
                    <span className="dash-line relative flex h-full w-10 shrink-0 items-center md:w-12">
                      <span className="z-10 mx-auto h-1 w-1 rounded bg-[var(--primary)] outline-4 outline-[var(--card-bg)] transition-all group-hover:h-5" />
                    </span>
                    <span className="text-75 min-w-0 flex-1 truncate pr-4 text-left font-bold transition-all group-hover:translate-x-1 group-hover:text-[var(--primary)]">
                      {post.data.title}
                    </span>
                    <span className="text-30 hidden max-w-[28%] shrink-0 truncate text-right text-sm md:block">
                      {post.data.tags.map((tag) => `#${tag}`).join(" ")}
                    </span>
                  </span>
                </Link>
              ))}
            </section>
          ))}
        {posts.length === 0 && (
          <p className="text-50 py-12 text-center">No posts match this filter.</p>
        )}
      </div>
    </MainGrid>
  );
}

function array(value?: string | string[]) {
  return value == null ? [] : Array.isArray(value) ? value : [value];
}
