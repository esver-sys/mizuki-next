import { getPostByRoute, renderMarkdown } from "@/lib/content";
import { verifyPassword } from "@/lib/passwords";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ slug: string[] }> }) {
  const { slug } = await params;
  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body.password === "string" && body.password.length <= 256) password = body.password;
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
  const post = await getPostByRoute(slug);
  if (!post || !post.data.encrypted || !post.data.passwordHash)
    return new Response("Not found", { status: 404 });
  if (!(await verifyPassword(password, post.data.passwordHash)))
    return new Response("Incorrect password", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  const rendered = await renderMarkdown(post.body, post);
  return Response.json(rendered, { headers: { "Cache-Control": "no-store" } });
}
