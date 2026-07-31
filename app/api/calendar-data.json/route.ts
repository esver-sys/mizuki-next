import { getAllPosts } from "@/lib/content";

export async function GET() {
  const posts = (await getAllPosts())
    .filter((post) => !post.data.draft)
    .map((post) => ({
      id: post.id,
      title: post.data.title,
      date: post.data.published.toISOString().slice(0, 10),
      url: post.url,
    }));
  return Response.json(posts, { headers: { "Cache-Control": "public, max-age=0, s-maxage=3600" } });
}
