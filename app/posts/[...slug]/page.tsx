import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { MainGrid } from "@/components/shell/MainGrid";
import { PostArticle } from "@/components/features/PostArticle";
import { getAllPosts, getPostByRoute, renderMarkdown } from "@/lib/content";
import { postMetadata } from "@/lib/post-metadata";

export async function generateStaticParams() {
  const posts = await getAllPosts();
  return posts.flatMap((post) => [
    { slug: post.slug.split("/") },
    ...(post.data.alias ? [{ slug: post.data.alias.replace(/^posts\//, "").split("/") }] : []),
  ]);
}
export async function generateMetadata({
  params,
}: {
  params: Promise<{ slug: string[] }>;
}): Promise<Metadata> {
  const { slug } = await params;
  const post = await getPostByRoute(slug);
  return post ? postMetadata(post) : {};
}

export default async function PostPage({ params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  const post = await getPostByRoute(slug);
  if (!post) notFound();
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
