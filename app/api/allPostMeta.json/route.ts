import { getAllPosts } from "@/lib/content";

export async function GET() {
  const posts = (await getAllPosts())
    .filter((post) => !post.data.draft)
    .map((post) => ({
      id: post.id,
      title: post.data.title,
      description: post.data.description || post.data.title,
      published: post.data.published.getTime(),
      category: post.data.category || "",
      password: Boolean(post.data.passwordHash),
      url: post.url,
    }))
    .sort((a, b) => b.published - a.published);
  return Response.json(posts, { headers: { "Cache-Control": "public, max-age=0, s-maxage=3600" } });
}
