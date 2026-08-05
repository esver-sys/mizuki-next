import { readFile } from "node:fs/promises";
import path from "node:path";
import { getProtectedAlbumPhoto, privateAlbumPath } from "@/lib/albums";
import { verifyAlbumMediaToken } from "@/lib/protected-media";

export const dynamic = "force-dynamic";

const contentTypes: Record<string, string> = {
  ".avif": "image/avif",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".webp": "image/webp",
};

export async function GET(request: Request, { params }: { params: { id: string; index: string } }) {
  const index = Number(params.index);
  if (!Number.isSafeInteger(index) || index < 0) return new Response("Not found", { status: 404 });
  if (!verifyAlbumMediaToken(new URL(request.url).searchParams.get("token"), params.id, index))
    return new Response("Not found", { status: 404 });
  const photo = await getProtectedAlbumPhoto(params.id, index);
  if (!photo) return new Response("Not found", { status: 404 });
  if (/^https?:\/\//.test(photo.src)) {
    const upstream = await fetch(photo.src, {
      headers: { "User-Agent": "Mizuki Next protected media" },
    });
    if (!upstream.ok || !upstream.body)
      return new Response("Upstream media unavailable", { status: 502 });
    return new Response(upstream.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": upstream.headers.get("content-type") || "application/octet-stream",
      },
    });
  }
  const file = path.basename(photo.src);
  try {
    const body = await readFile(privateAlbumPath(params.id, file));
    return new Response(body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type":
          contentTypes[path.extname(file).toLowerCase()] || "application/octet-stream",
      },
    });
  } catch {
    return new Response("Not found", { status: 404 });
  }
}
