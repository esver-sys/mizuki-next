import { createHmac, timingSafeEqual } from "node:crypto";

interface MediaToken {
  album: string;
  index: number;
  expiresAt: number;
}

const tokenLifetimeMs = 5 * 60 * 1000;

function secret() {
  const value = process.env.CONTENT_MEDIA_SIGNING_SECRET;
  if (!value)
    throw new Error("CONTENT_MEDIA_SIGNING_SECRET must be set to unlock protected albums");
  return value;
}

function signature(payload: string) {
  return createHmac("sha256", secret()).update(payload).digest("base64url");
}

export function signedAlbumMediaUrl(album: string, index: number) {
  const payload = Buffer.from(
    JSON.stringify({ album, index, expiresAt: Date.now() + tokenLifetimeMs } satisfies MediaToken)
  ).toString("base64url");
  const token = `${payload}.${signature(payload)}`;
  return `/api/media/album/${encodeURIComponent(album)}/${index}?token=${encodeURIComponent(token)}`;
}

export function verifyAlbumMediaToken(token: string | null, album: string, index: number) {
  if (!token) return false;
  const [payload, received] = token.split(".");
  if (!payload || !received) return false;
  try {
    const expected = signature(payload);
    const expectedBuffer = Buffer.from(expected);
    const receivedBuffer = Buffer.from(received);
    if (
      expectedBuffer.length !== receivedBuffer.length ||
      !timingSafeEqual(expectedBuffer, receivedBuffer)
    )
      return false;
    const decoded = JSON.parse(Buffer.from(payload, "base64url").toString("utf8")) as MediaToken;
    return (
      decoded.album === album &&
      decoded.index === index &&
      Number.isSafeInteger(decoded.expiresAt) &&
      decoded.expiresAt > Date.now()
    );
  } catch {
    return false;
  }
}
