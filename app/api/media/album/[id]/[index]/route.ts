import { readFile } from "node:fs/promises";
import path from "node:path";
import { getProtectedAlbumPhoto, privateAlbumPath } from "@/lib/albums";
import { verifyAlbumMediaToken } from "@/lib/protected-media";

export const dynamic = "force-dynamic";

const contentTypes: Record<string, string> = {
  ".avif": "image/avif",
  ".bmp": "image/bmp",
  ".gif": "image/gif",
  ".jpeg": "image/jpeg",
  ".jpg": "image/jpeg",
  ".png": "image/png",
  ".svg": "image/svg+xml",
  ".tif": "image/tiff",
  ".tiff": "image/tiff",
  ".webp": "image/webp",
};

// 代理外链图片时只允许 https，并拒绝解析到私网/环回地址的主机名，防止把该接口当作 SSRF 代理
function assertSafeExternalUrl(raw: string): URL {
  const url = new URL(raw);
  if (url.protocol !== "https:") throw new Error("Only https external media URLs are allowed");
  const hostname = url.hostname.toLowerCase();
  const isPrivateIPv4 = (host: string) => {
    const octets = host.split(".");
    if (octets.length !== 4 || octets.some((octet) => !/^\d{1,3}$/.test(octet))) return false;
    const [a, b] = octets.map(Number);
    return (
      a === 0 ||
      a === 10 ||
      a === 127 ||
      (a === 100 && b >= 64 && b <= 127) ||
      (a === 169 && b === 254) ||
      (a === 172 && b >= 16 && b <= 31) ||
      (a === 192 && b === 168)
    );
  };
  if (
    hostname === "localhost" ||
    hostname.endsWith(".localhost") ||
    hostname.endsWith(".internal") ||
    hostname.endsWith(".local") ||
    hostname === "metadata.google.internal" ||
    isPrivateIPv4(hostname)
  )
    throw new Error("External media host is not allowed");
  return url;
}

export async function GET(
  request: Request,
  { params }: { params: Promise<{ id: string; index: string }> }
) {
  const { id, index: indexParam } = await params;
  const index = Number(indexParam);
  if (!Number.isSafeInteger(index) || index < 0) return new Response("Not found", { status: 404 });
  if (!verifyAlbumMediaToken(new URL(request.url).searchParams.get("token"), id, index))
    return new Response("Not found", { status: 404 });
  const photo = await getProtectedAlbumPhoto(id, index);
  if (!photo) return new Response("Not found", { status: 404 });
  if (/^https?:\/\//.test(photo.src)) {
    let upstreamUrl: URL;
    try {
      upstreamUrl = assertSafeExternalUrl(photo.src);
    } catch {
      return new Response("Not found", { status: 404 });
    }
    let upstream: Response;
    try {
      upstream = await fetch(upstreamUrl, {
        headers: { "User-Agent": "Mizuki Next protected media" },
        signal: AbortSignal.timeout(10_000),
        redirect: "error",
      });
    } catch {
      return new Response("Upstream media unavailable", { status: 502 });
    }
    const contentType = upstream.headers.get("content-type") || "";
    if (!upstream.ok || !upstream.body || !contentType.startsWith("image/"))
      return new Response("Upstream media unavailable", { status: 502 });
    return new Response(upstream.body, {
      headers: {
        "Cache-Control": "private, no-store",
        "Content-Type": contentType,
      },
    });
  }
  const file = path.basename(photo.src);
  try {
    const body = await readFile(privateAlbumPath(id, file));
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
