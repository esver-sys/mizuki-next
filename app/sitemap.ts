import type { MetadataRoute } from "next";
import { siteConfig } from "@/config";
import { getAlbums } from "@/lib/albums";
import { getAllPosts } from "@/lib/content";

export default async function sitemap(): Promise<MetadataRoute.Sitemap> {
  const base = siteConfig.siteURL;
  const featurePaths = Object.entries(siteConfig.featurePages)
    .filter(([, enabled]) => enabled)
    .map(
      ([key]) =>
        ({
          anime: "anime",
          diary: "diary",
          friends: "friends",
          projects: "projects",
          skills: "skills",
          timeline: "timeline",
          albums: "albums",
          devices: "devices",
          aiTools: "ai-tools",
          tools: "tools",
          imageCurve: "other/image-curve",
        })[key]
    )
    .filter((path): path is string => Boolean(path));
  const staticPaths = [
    "",
    "about",
    "archive",
    "rss",
    "atom",
    ...featurePaths,
    ...(siteConfig.featurePages.tools ? ["tools/video-converter"] : []),
    ...(siteConfig.featurePages.tools ? ["tools/image-converter"] : []),
  ];
  const pages: MetadataRoute.Sitemap = staticPaths.map((route) => ({
    url: new URL(`/${route}${route ? "/" : ""}`, base).toString(),
    changeFrequency: route ? "monthly" : "daily",
    priority: route ? 0.7 : 1,
  }));
  const posts: MetadataRoute.Sitemap = (await getAllPosts())
    .filter((post) => !post.data.draft && !post.data.encrypted)
    .map((post) => ({
      url: new URL(post.url, base).toString(),
      lastModified: post.data.updated ?? post.data.published,
      changeFrequency: "monthly",
      priority: 0.8,
    }));
  const albums: MetadataRoute.Sitemap = siteConfig.featurePages.albums
    ? (await getAlbums())
        .filter((album) => !album.protected)
        .map((album) => ({
          url: new URL(`/albums/${album.id}/`, base).toString(),
          lastModified: album.date === "1970-01-01" ? undefined : new Date(album.date),
          changeFrequency: "yearly",
          priority: 0.5,
        }))
    : [];
  return [...pages, ...posts, ...albums];
}
