import type { Metadata } from "next";
import { profileConfig, siteConfig } from "@/config";
import type { PostEntry } from "./content-types";

function ogImage(post: PostEntry) {
  // 加密文章的描述/封面属于公开元数据，但封面可能指向作者视为私密的本站图片；
  // OG 预览统一退回站点 Logo，正文描述仍照常输出
  if (post.data.encrypted) return "/assets/home/default-logo.webp";
  if (!siteConfig.generateOgImages) return post.cover;
  const parts = post.slug.split("/").map(encodeURIComponent);
  parts[parts.length - 1] += ".png";
  return `/og/${parts.join("/")}`;
}

export function postMetadata(post: PostEntry): Metadata {
  const description = post.data.description || post.data.title;
  const image = ogImage(post);
  return {
    title: post.data.title,
    description,
    keywords: post.data.tags,
    authors: [{ name: post.data.author || profileConfig.name }],
    alternates: { canonical: post.url },
    openGraph: {
      type: "article",
      siteName: siteConfig.title,
      title: post.data.title,
      description,
      url: post.url,
      publishedTime: post.data.published.toISOString(),
      modifiedTime: post.data.updated?.toISOString(),
      tags: post.data.tags,
      images: image ? [{ url: image, alt: post.data.title }] : undefined,
    },
    twitter: {
      card: image ? "summary_large_image" : "summary",
      title: post.data.title,
      description,
      images: image ? [image] : undefined,
    },
  };
}
