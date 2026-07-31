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
  params: { slug: string[] };
}): Promise<Metadata> {
  const post = await getPostByRoute(params.slug);
  return post ? postMetadata(post) : {};
}

export default async function PostPage({ params }: { params: { slug: string[] } }) {
  const post = await getPostByRoute(params.slug);
  if (!post) notFound();
  const { headings } = await renderMarkdown(post.body, post);
  return (
    <MainGrid
      title={post.data.title}
      date={post.data.published}
      category={post.data.category}
      words={post.words}
      headings={headings}
    >
      <PostArticle post={post} />
    </MainGrid>
  );
}
