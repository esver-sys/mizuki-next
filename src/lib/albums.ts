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
  passwordHash?: string;
  photos?: Photo[];
}

interface AlbumEntry extends AlbumGroup {
  root: "public" | "private";
  passwordHash?: string;
  privatePhotos: Photo[];
}

const publicAlbumsRoot = path.join(process.cwd(), "public", "images", "albums");
const privateAlbumsRoot = path.join(process.cwd(), "content", "albums");
const protectedCover = "/assets/home/default-logo.webp";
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

async function directoryIds(root: string) {
  try {
    return (await readdir(root, { withFileTypes: true }))
      .filter((entry) => entry.isDirectory())
      .map((entry) => entry.name);
  } catch {
    return [];
  }
}

async function localPhotos(directory: string, id: string, root: AlbumEntry["root"]) {
  const files = await readdir(directory);
  return Promise.all(
    files
      .filter(
        (file) =>
          imageExtensions.has(path.extname(file).toLowerCase()) &&
          file !== "cover.webp" &&
          file !== "cover.jpg"
      )
      .map(async (file, index) => {
        const metadata = await stat(path.join(directory, file));
        return {
          id: `${id}-${index}`,
          src: root === "public" ? `/images/albums/${id}/${file}` : file,
          alt: path.basename(file, path.extname(file)),
          title: path.basename(file, path.extname(file)),
          date: metadata.mtime.toISOString().slice(0, 10),
        } satisfies Photo;
      })
  );
}

async function readAlbum(id: string, root: AlbumEntry["root"]): Promise<AlbumEntry | null> {
  const base = root === "public" ? publicAlbumsRoot : privateAlbumsRoot;
  const directory = path.join(base, id);
  let info: AlbumInfo;
  try {
    info = JSON.parse(await readFile(path.join(directory, "info.json"), "utf8")) as AlbumInfo;
  } catch {
    return null;
  }
  if (info.hidden) return null;
  const protectedAlbum = Boolean(info.passwordHash);
  let privatePhotos: Photo[];
  let cover = info.cover || "";
  if (info.mode === "external") {
    if (!cover) return null;
    privatePhotos = (info.photos || []).filter((photo) => Boolean(photo.src));
  } else {
    const files = await readdir(directory);
    const coverFile = files.includes("cover.webp")
      ? "cover.webp"
      : files.includes("cover.jpg")
        ? "cover.jpg"
        : "";
    if (!coverFile) return null;
    cover = root === "public" ? `/images/albums/${id}/${coverFile}` : coverFile;
    privatePhotos = await localPhotos(directory, id, root);
  }
  const publicPhotos = protectedAlbum ? [] : privatePhotos;
  return {
    id,
    title: info.title || id,
    description: info.description || "",
    cover: protectedAlbum ? protectedCover : cover,
    date: info.date || "1970-01-01",
    location: info.location || "",
    tags: info.tags || [],
    photos: publicPhotos,
    photoCount: privatePhotos.length,
    protected: protectedAlbum,
    root,
    passwordHash: info.passwordHash,
    privatePhotos,
  };
}

const getAlbumEntries = cache(async () => {
  const [publicIds, privateIds] = await Promise.all([
    directoryIds(publicAlbumsRoot),
    directoryIds(privateAlbumsRoot),
  ]);
  const entries = await Promise.all([
    ...publicIds.map((id) => readAlbum(id, "public")),
    ...privateIds.map((id) => readAlbum(id, "private")),
  ]);
  const albums = entries.filter((album): album is AlbumEntry => Boolean(album));
  const duplicate = albums.find(
    (album, index) => albums.findIndex((item) => item.id === album.id) !== index
  );
  if (duplicate) throw new Error(`Album ID collision: ${duplicate.id}`);
  return albums.sort((a, b) => b.date.localeCompare(a.date));
});

function publicAlbum(album: AlbumEntry): AlbumGroup {
  return {
    id: album.id,
    title: album.title,
    description: album.description,
    cover: album.cover,
    date: album.date,
    location: album.location,
    tags: album.tags,
    photos: album.photos,
    photoCount: album.photoCount,
    protected: album.protected,
  };
}

export const getAlbums = cache(async (): Promise<AlbumGroup[]> =>
  (await getAlbumEntries()).map(publicAlbum)
);

export const getAlbum = cache(async (id: string) => {
  const album = (await getAlbumEntries()).find((item) => item.id === id);
  return album ? publicAlbum(album) : undefined;
});

export const getProtectedAlbum = cache(async (id: string) => {
  const album = (await getAlbumEntries()).find((item) => item.id === id);
  return album?.protected ? album : undefined;
});

export async function getProtectedAlbumPhoto(id: string, index: number) {
  const album = await getProtectedAlbum(id);
  return album?.privatePhotos[index];
}

export function privateAlbumPath(id: string, file: string) {
  return path.join(privateAlbumsRoot, id, file);
}
