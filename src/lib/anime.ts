import { readFile } from "node:fs/promises";
import path from "node:path";
import { cache } from "react";
import { siteConfig } from "@/config";
import localAnimeList, { type AnimeItem } from "@/data/anime";

interface RawAnimeItem extends Partial<Omit<AnimeItem, "rating" | "progress" | "totalEpisodes">> {
  rating?: number | string;
  progress?: number | string;
  totalEpisodes?: number | string;
}

function normalize(item: RawAnimeItem): AnimeItem {
  const statuses = new Set<AnimeItem["status"]>([
    "watching",
    "completed",
    "planned",
    "onhold",
    "dropped",
  ]);
  return {
    title: item.title || "Unknown",
    status: statuses.has(item.status as AnimeItem["status"])
      ? (item.status as AnimeItem["status"])
      : "planned",
    rating: Number(item.rating) || 0,
    cover: item.cover || "",
    description: item.description || "",
    episodes: item.episodes || "",
    year: item.year || "",
    genre: Array.isArray(item.genre) ? item.genre : [],
    studio: item.studio || "",
    link: item.link || "",
    progress: Number(item.progress) || 0,
    totalEpisodes: Number(item.totalEpisodes) || 0,
    startDate: item.startDate || "",
    endDate: item.endDate || "",
  };
}

async function cachedList(file: string) {
  try {
    const data = JSON.parse(
      await readFile(path.join(process.cwd(), "src", "data", file), "utf8")
    ) as RawAnimeItem[];
    return data.map(normalize);
  } catch {
    return [];
  }
}

function remoteAllowed(fetchOnDev: boolean | undefined) {
  return process.env.NODE_ENV !== "development" || fetchOnDev === true;
}

async function bangumiList() {
  const userId = siteConfig.bangumi?.userId?.trim();
  if (!userId || userId === "your-bangumi-id" || !remoteAllowed(siteConfig.bangumi?.fetchOnDev))
    return [];
  try {
    const response = await fetch(
      `https://api.bgm.tv/v0/users/${encodeURIComponent(userId)}/collections?subject_type=2&limit=100`,
      {
        headers: { "User-Agent": "Mizuki Next anime page" },
        next: { revalidate: 3600 },
      }
    );
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      data?: Array<{
        type?: number;
        subject?: {
          name?: string;
          name_cn?: string;
          date?: string;
          eps?: number;
          summary?: string;
          url?: string;
          images?: { large?: string; common?: string };
          rating?: { score?: number };
          tags?: Array<{ name?: string }>;
        };
      }>;
    };
    return (payload.data || []).map(({ type, subject }) => {
      const status: Record<number, AnimeItem["status"]> = {
        1: "planned",
        2: "watching",
        3: "completed",
        4: "onhold",
        5: "dropped",
      };
      return normalize({
        title: subject?.name_cn || subject?.name,
        status: status[type || 1],
        rating: subject?.rating?.score,
        cover: subject?.images?.large || subject?.images?.common,
        description: subject?.summary,
        episodes: subject?.eps ? `${subject.eps} 集` : "",
        year: subject?.date?.slice(0, 4),
        genre: subject?.tags?.map((tag) => tag.name || "").filter(Boolean),
        link: subject?.url ? `https://bgm.tv${subject.url}` : "",
        progress: type === 3 ? subject?.eps : 0,
        totalEpisodes: subject?.eps,
        startDate: subject?.date,
      });
    });
  } catch {
    return [];
  }
}

function bilibiliCover(source: string) {
  const config = siteConfig.bilibili;
  let cover = source;
  if (config?.useWebp && cover && !/\.webp(?:$|[?@])/i.test(cover)) cover = `${cover}@.webp`;
  return config?.coverMirror ? `${config.coverMirror}${encodeURIComponent(cover)}` : cover;
}

async function bilibiliList() {
  const vmid = siteConfig.bilibili?.vmid?.trim();
  if (!vmid || vmid === "your-bilibili-vmid" || !remoteAllowed(siteConfig.bilibili?.fetchOnDev))
    return [];
  try {
    const response = await fetch(
      `https://api.bilibili.com/x/space/bangumi/follow/list?vmid=${encodeURIComponent(vmid)}&type=1&pn=1&ps=100`,
      { next: { revalidate: 3600 } }
    );
    if (!response.ok) return [];
    const payload = (await response.json()) as {
      data?: {
        list?: Array<{
          title?: string;
          cover?: string;
          evaluate?: string;
          url?: string;
          index_show?: string;
          progress?: string;
          season_id?: number;
        }>;
      };
    };
    return (payload.data?.list || []).map((item) => {
      const completed = /已看完|完结|全\d+话/.test(item.progress || "");
      const watched = Number((item.progress || "").match(/\d+/)?.[0] || 0);
      const total = Number((item.index_show || "").match(/\d+/)?.[0] || 0);
      return normalize({
        title: item.title,
        status: completed ? "completed" : watched ? "watching" : "planned",
        cover: bilibiliCover(item.cover || ""),
        description: item.evaluate,
        episodes: item.index_show,
        link:
          item.url ||
          (item.season_id ? `https://www.bilibili.com/bangumi/media/md${item.season_id}` : ""),
        progress: watched,
        totalEpisodes: total,
      });
    });
  } catch {
    return [];
  }
}

export const getConfiguredAnimeList = cache(async (): Promise<AnimeItem[]> => {
  const mode = siteConfig.anime?.mode || "local";
  if (mode === "local") return localAnimeList;
  const file = mode === "bangumi" ? "bangumi-data.json" : "bilibili-data.json";
  const remote = mode === "bangumi" ? await bangumiList() : await bilibiliList();
  if (remote.length) return remote;
  const stored = await cachedList(file);
  return stored.length ? stored : localAnimeList;
});
