import { cache } from "react";
import { readdir, readFile, stat } from "node:fs/promises";
import path from "node:path";
import type { AlbumGroup, Photo } from "@/types/album";

interface AlbumInfo {
  mode?: string;
  hidden?: boolean;
  title?: string;
  description?: string;
  cover?: string;
  date?: string;
  location?: string;
  tags?: string[];
  password?: string;
  passwordHint?: string;
  photos?: Photo[];
}

const albumsRoot = path.join(process.cwd(), "public", "images", "albums");
const imageExtensions = new Set([
  ".jpg",
  ".jpeg",
  ".png",
  ".gif",
  ".webp",
  ".svg",
  ".avif",
  ".bmp",
  ".tiff",
  ".tif",
]);

export const getAlbums = cache(async (): Promise<AlbumGroup[]> => {
  let entries;
  try {
    entries = await readdir(albumsRoot, { withFileTypes: true });
  } catch {
    return [];
  }
  const albums = await Promise.all(
    entries.filter((entry) => entry.isDirectory()).map((entry) => readAlbum(entry.name))
  );
  return albums
    .filter((album): album is AlbumGroup => Boolean(album))
    .sort((a, b) => b.date.localeCompare(a.date));
});

async function readAlbum(id: string): Promise<AlbumGroup | null> {
  const directory = path.join(albumsRoot, id);
  let info: AlbumInfo;
  try {
    info = JSON.parse(await readFile(path.join(directory, "info.json"), "utf8")) as AlbumInfo;
  } catch {
    return null;
  }
  if (info.hidden) return null;
  if (info.mode === "external") {
    if (!info.cover) return null;
    return {
      id,
      title: info.title || id,
      description: info.description || "",
      cover: info.cover,
      date: info.date || "1970-01-01",
      location: info.location || "",
      tags: info.tags || [],
      photos: (info.photos || []).filter((photo) => Boolean(photo.src)),
      password: info.password,
      passwordHint: info.passwordHint,
    };
  }
  const files = await readdir(directory);
  const coverFile = files.includes("cover.webp")
    ? "cover.webp"
    : files.includes("cover.jpg")
      ? "cover.jpg"
      : "";
  if (!coverFile) return null;
  const photos = await Promise.all(
    files
      .filter(
        (file) =>
          imageExtensions.has(path.extname(file).toLowerCase()) &&
          file !== "cover.webp" &&
          file !== "cover.jpg"
      )
      .map(async (file, index) => {
        const name = path.basename(file, path.extname(file));
        const metadata = await stat(path.join(directory, file));
        return {
          id: `${id}-${index}`,
          src: `/images/albums/${id}/${file}`,
          alt: name,
          title: name,
          date: metadata.mtime.toISOString().slice(0, 10),
        } satisfies Photo;
      })
  );
  return {
    id,
    title: info.title || id,
    description: info.description || "",
    cover: `/images/albums/${id}/${coverFile}`,
    date: info.date || "1970-01-01",
    location: info.location || "",
    tags: info.tags || [],
    photos,
    password: info.password,
    passwordHint: info.passwordHint,
  };
}

export async function getAlbum(id: string) {
  return (await getAlbums()).find((album) => album.id === id);
}
