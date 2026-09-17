import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { PAGE_SIZE } from "@/constants/constants";
import { MainGrid } from "@/components/shell/MainGrid";
import { CategoryBar, Pagination, PostList } from "@/components/features/PostList";
import { PostArticle } from "@/components/features/PostArticle";
import { getAllPosts, getPostByRoute, renderMarkdown, toPostSummary } from "@/lib/content";
import { postMetadata } from "@/lib/post-metadata";

export async function generateStaticParams() {
  const posts = await getAllPosts();
  const pages = Math.ceil(posts.length / PAGE_SIZE);
  return [
    ...Array.from({ length: Math.max(0, pages - 1) }, (_, index) => ({
      permalink: [String(index + 2)],
    })),
    ...posts
      .filter((post) => post.data.permalink || !post.url.startsWith("/posts/"))
      .map((post) => ({ permalink: post.url.replace(/^\/+|\/+$/g, "").split("/") })),
  ];
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ permalink: string[] }>;
}): Promise<Metadata> {
  const { permalink } = await params;
  if (permalink.length === 1 && /^\d+$/.test(permalink[0])) {
    const numeric = Number(permalink[0]);
    if (numeric > 1)
      return {
        title: `Page ${permalink[0]}`,
        alternates: { canonical: `/${permalink[0]}/` },
      };
    return {};
  }
  const post = await getPostByRoute(permalink);
  return post ? postMetadata(post) : {};
}

export default async function RootDynamicPage({
  params,
}: {
  params: Promise<{ permalink: string[] }>;
}) {
  const { permalink } = await params;
  const numeric = permalink.length === 1 ? Number(permalink[0]) : Number.NaN;
  if (Number.isInteger(numeric) && numeric > 1) {
    const posts = await getAllPosts(),
      pages = Math.ceil(posts.length / PAGE_SIZE);
    if (numeric > pages) notFound();
    const summaries = posts
      .slice((numeric - 1) * PAGE_SIZE, numeric * PAGE_SIZE)
      .map(toPostSummary);
    return (
      <MainGrid home>
        <CategoryBar />
        <PostList posts={summaries} />
        <Pagination current={numeric} pages={pages} />
      </MainGrid>
    );
  }
  const post = await getPostByRoute(permalink);
  if (!post || (!post.data.permalink && post.url.startsWith("/posts/"))) notFound();
  const rendered = post.data.encrypted ? undefined : await renderMarkdown(post.body, post);
  return (
    <MainGrid
      title={post.data.title}
      date={post.data.published}
      category={post.data.category}
      words={post.words}
      headings={rendered?.headings}
    >
      <PostArticle post={post} rendered={rendered} />
    </MainGrid>
  );
}
