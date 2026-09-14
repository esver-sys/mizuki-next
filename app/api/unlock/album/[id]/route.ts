import { getProtectedAlbum } from "@/lib/albums";
import { verifyPassword } from "@/lib/passwords";
import { signedAlbumMediaUrl } from "@/lib/protected-media";

export const dynamic = "force-dynamic";

export async function POST(request: Request, { params }: { params: Promise<{ id: string }> }) {
  const { id } = await params;
  let password = "";
  try {
    const body = (await request.json()) as { password?: unknown };
    if (typeof body.password === "string" && body.password.length <= 256) password = body.password;
  } catch {
    return new Response("Invalid request", { status: 400 });
  }
  const album = await getProtectedAlbum(id);
  if (!album?.passwordHash) return new Response("Not found", { status: 404 });
  if (!(await verifyPassword(password, album.passwordHash)))
    return new Response("Incorrect password", {
      status: 401,
      headers: { "Cache-Control": "no-store" },
    });
  try {
    return Response.json(
      {
        photos: album.privatePhotos.map((photo, index) => ({
          ...photo,
          src: signedAlbumMediaUrl(album.id, index),
          thumbnail: undefined,
        })),
      },
      { headers: { "Cache-Control": "no-store" } }
    );
  } catch {
    return new Response("Protected media is unavailable", { status: 503 });
  }
}
