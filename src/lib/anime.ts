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

const validStatus = new Set<AnimeItem["status"]>([
  "watching",
  "completed",
  "planned",
  "onhold",
  "dropped",
]);

export const getConfiguredAnimeList = cache(async (): Promise<AnimeItem[]> => {
  const mode = siteConfig.anime?.mode || "local";
  if (mode === "local") return localAnimeList;
  const file =
    mode === "bangumi" ? "bangumi-data.json" : mode === "bilibili" ? "bilibili-data.json" : "";
  if (!file) return [];
  try {
    const data = JSON.parse(
      await readFile(path.join(process.cwd(), "src", "data", file), "utf8")
    ) as RawAnimeItem[];
    return data.map((item) => ({
      title: item.title || "Unknown",
      status: validStatus.has(item.status as AnimeItem["status"])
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
      totalEpisodes: Number(item.totalEpisodes) || 12,
      startDate: item.startDate || "",
      endDate: item.endDate || "",
    }));
  } catch {
    return [];
  }
});
