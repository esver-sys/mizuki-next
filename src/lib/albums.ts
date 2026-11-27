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
const protectedCover = "/assets/images/protected-album-cover.webp";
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
  // readdir 的返回顺序依文件系统而定；先排序保证签名 URL 中的 index 与照片的对应关系跨构建稳定
  const files = (await readdir(directory)).sort((a, b) => a.localeCompare(b));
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
  } catch (error) {
    if ((error as NodeJS.ErrnoException).code !== "ENOENT")
      console.error(`Failed to parse album info: ${directory}/info.json`, error);
    return null;
  }
  if (info.hidden) return null;
  const protectedAlbum = Boolean(info.passwordHash);
  // public/ 下的文件由静态服务直接提供，密码保护形同虚设；必须放在 content/albums/
  if (protectedAlbum && root === "public")
    throw new Error(
      `Protected album ${id} must live under content/albums/, not public/images/albums/`
    );
  let privatePhotos: Photo[];
  let cover = info.cover || "";
  if (info.mode === "external") {
    if (!cover && !protectedAlbum) return null;
    privatePhotos = (info.photos || []).filter((photo) => Boolean(photo.src));
  } else {
    const files = await readdir(directory);
    const coverFile = files.includes("cover.webp")
      ? "cover.webp"
      : files.includes("cover.jpg")
        ? "cover.jpg"
        : "";
    if (!coverFile && !protectedAlbum) return null;
    cover = coverFile ? (root === "public" ? `/images/albums/${id}/${coverFile}` : coverFile) : "";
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
  const seen = new Set<string>();
  for (const album of albums) {
    if (seen.has(album.id)) throw new Error(`Album ID collision: ${album.id}`);
    seen.add(album.id);
  }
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
  // 纵深防御：两个参数都进入文件系统拼接，拒绝任何路径片段
  if (path.basename(id) !== id || path.basename(file) !== file)
    throw new Error("Invalid album media path");
  return path.join(privateAlbumsRoot, id, file);
}
