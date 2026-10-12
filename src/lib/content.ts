import { cache } from "react";
import { readdir, readFile } from "node:fs/promises";
import path from "node:path";
import matter from "gray-matter";
import GithubSlugger from "github-slugger";
import readingTime from "reading-time";
import rehypeAutolinkHeadings from "rehype-autolink-headings";
import rehypeHighlight from "rehype-highlight";
import rehypeKatex from "rehype-katex";
import rehypeRaw from "rehype-raw";
import rehypeSlug from "rehype-slug";
import rehypeStringify from "rehype-stringify";
import remarkDirective from "remark-directive";
import remarkGfm from "remark-gfm";
import remarkMath from "remark-math";
import remarkParse from "remark-parse";
import remarkRehype from "remark-rehype";
import { unified } from "unified";
import { visit } from "unist-util-visit";
import { expressiveCodeConfig, markdownConfig, permalinkConfig } from "@/config";
import type { Heading, Image } from "mdast";
import type {
  MarkdownHeading,
  PostEntry,
  PostFrontmatter,
  PostSummary,
  RenderedMarkdown,
} from "./content-types";
import {
  rehypeImageLinks,
  rehypeExpressiveCode,
  remarkAutoImageGrid,
  rehypeMizukiComponents,
  remarkDiagrams,
  remarkMizukiDirectives,
  remarkWikiLinks,
} from "./markdown-plugins";

const contentRoot = path.join(process.cwd(), "content");
const postsRoot = path.join(contentRoot, "posts");

async function markdownFiles(directory: string): Promise<string[]> {
  const files: string[] = [];
  for (const entry of await readdir(directory, { withFileTypes: true })) {
    const target = path.join(directory, entry.name);
    if (entry.isDirectory()) files.push(...(await markdownFiles(target)));
    else if (/\.mdx?$/.test(entry.name)) files.push(target);
  }
  return files;
}

function normalizeSlug(file: string, root = postsRoot) {
  return path
    .relative(root, file)
    .replaceAll("\\", "/")
    .replace(/\.mdx?$/, "")
    .replace(/\/index$/, "");
}

function parseDate(value: unknown, fallback?: Date) {
  if (value instanceof Date && !Number.isNaN(value.getTime())) return value;
  const date = value ? new Date(String(value)) : fallback;
  if (date && !Number.isNaN(date.getTime())) return date;
  if (fallback) return fallback;
  throw new Error(`Invalid date value: ${String(value)}`);
}

function frontmatter(data: Record<string, unknown>): PostFrontmatter {
  if (typeof data.title !== "string" || !data.title.trim())
    throw new Error("Post title is required");
  if (!data.published) throw new Error(`Post ${data.title} is missing published`);
  const encrypted = data.encrypted === true;
  const passwordHash = typeof data.passwordHash === "string" ? data.passwordHash.trim() : "";
  if (encrypted && !passwordHash)
    throw new Error(`Encrypted post ${data.title} is missing passwordHash`);
  const permalinkId = typeof data.permalinkId === "number" ? data.permalinkId : undefined;
  if (permalinkId != null && (!Number.isSafeInteger(permalinkId) || permalinkId < 1))
    throw new Error(`Post ${data.title} has an invalid permalinkId`);
  return {
    title: data.title,
    published: parseDate(data.published),
    updated: data.updated ? parseDate(data.updated) : undefined,
    draft: data.draft === true,
    description: typeof data.description === "string" ? data.description : "",
    image: typeof data.image === "string" ? data.image : "",
    tags: Array.isArray(data.tags) ? data.tags.map(String) : [],
    category: typeof data.category === "string" ? data.category.trim() : "",
    lang: typeof data.lang === "string" ? data.lang : "",
    pinned: data.pinned === true,
    comment: data.comment !== false,
    priority: typeof data.priority === "number" ? data.priority : undefined,
    author: typeof data.author === "string" ? data.author : "",
    sourceLink: typeof data.sourceLink === "string" ? data.sourceLink : "",
    licenseName: typeof data.licenseName === "string" ? data.licenseName : "",
    licenseUrl: typeof data.licenseUrl === "string" ? data.licenseUrl : "",
    encrypted,
    passwordHash,
    hideHomeContent: typeof data.hideHomeContent === "boolean" ? data.hideHomeContent : undefined,
    alias: typeof data.alias === "string" ? data.alias : undefined,
    permalink: typeof data.permalink === "string" ? data.permalink : undefined,
    permalinkId,
  };
}

function publicPostImage(value: string, slug: string) {
  if (!value) return undefined;
  if (/^(?:https?:)?\/\//.test(value) || value.startsWith("/")) return value;
  const directory = slug.includes("/") ? slug.slice(0, slug.lastIndexOf("/")) : slug;
  return `/content/posts/${directory ? `${directory}/` : ""}${value.replace(/^\.\//, "")}`;
}

function postUrl(post: { slug: string; data: PostFrontmatter }) {
  if (post.data.permalink) return `/${post.data.permalink.replace(/^\/+|\/+$/g, "")}/`;
  if (permalinkConfig.enable) {
    const date = post.data.published;
    const name = post.slug;
    const requiresPermalinkId = permalinkConfig.format.includes("%post_id%");
    if (requiresPermalinkId && post.data.permalinkId == null)
      throw new Error(
        `Post ${post.slug} requires a permalinkId for the configured permalink format`
      );
    const generated = permalinkConfig.format
      .replaceAll("%year%", String(date.getFullYear()))
      .replaceAll("%monthnum%", String(date.getMonth() + 1).padStart(2, "0"))
      .replaceAll("%day%", String(date.getDate()).padStart(2, "0"))
      .replaceAll("%post_id%", String(post.data.permalinkId ?? ""))
      .replaceAll("%postname%", name)
      .replaceAll("%raw_postname%", name)
      .replaceAll("%category%", post.data.category || "uncategorized");
    return `/${generated.replace(/^\/+|\/+$/g, "")}/`;
  }
  return `/posts/${(post.data.alias || post.slug).replace(/^\/+|\/+$/g, "")}/`;
}

function assertUnique(values: Iterable<[string, string]>, label: string) {
  const seen = new Map<string, string>();
  for (const [value, owner] of values) {
    const existing = seen.get(value);
    if (existing)
      throw new Error(`${label} collision: ${value} is used by ${existing} and ${owner}`);
    seen.set(value, owner);
  }
}

function wordCount(body: string) {
  const clean = body.replace(/```[\s\S]*?```/g, "").replace(/`[^`]+`/g, "");
  const cjk =
    clean.match(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af\u3000-\u303f\uff00-\uffef]/g)?.length ??
    0;
  return (
    cjk +
    clean
      .replace(/[\u4e00-\u9fa5\u3040-\u30ff\uac00-\ud7af\u3000-\u303f\uff00-\uffef]/g, " ")
      .split(/\s+/)
      .filter(Boolean).length
  );
}

export const getAllPosts = cache(async (): Promise<PostEntry[]> => {
  const files = await markdownFiles(postsRoot);
  const initial = await Promise.all(
    files.map(async (file): Promise<PostEntry | null> => {
      const parsed = matter(await readFile(file, "utf8"));
      if (process.env.NODE_ENV === "production" && parsed.data.draft === true) return null;
      const data = frontmatter(parsed.data);
      const slug = normalizeSlug(file);
      const stats = readingTime(parsed.content);
      return {
        id: path.basename(file),
        slug,
        filePath: file,
        body: parsed.content,
        data,
        url: "",
        cover: publicPostImage(data.image, slug),
        words: wordCount(parsed.content),
        minutes: Math.max(1, Math.ceil(stats.minutes)),
      };
    })
  );

  const visible = initial.filter((post): post is PostEntry => post != null);
  assertUnique(
    visible.map((post) => [post.slug, post.slug]),
    "Post slug"
  );
  assertUnique(
    visible.flatMap((post) => [
      [`posts/${post.slug}`, post.slug],
      ...(post.data.alias
        ? [[`posts/${post.data.alias.replace(/^posts\//, "")}`, post.slug] as [string, string]]
        : []),
    ]),
    "Post route"
  );
  if (permalinkConfig.enable && permalinkConfig.format.includes("%post_id%"))
    assertUnique(
      visible.map((post) => [String(post.data.permalinkId), post.slug]),
      "Permalink ID"
    );
  for (const post of visible) {
    post.url = postUrl(post);
    const root = post.url.replace(/^\/+|\/+$/g, "");
    if (/^\d+$/.test(root) && Number(root) > 1)
      throw new Error(`Post ${post.slug} conflicts with the /${root}/ pagination route`);
  }
  assertUnique(
    visible.map((post) => [post.url, post.slug]),
    "Post URL"
  );

  const chronological = [...visible].sort(
    (a, b) => b.data.published.getTime() - a.data.published.getTime()
  );
  chronological.forEach((post, index) => {
    post.prev = chronological[index + 1] ? toPostSummary(chronological[index + 1]) : undefined;
    post.next = chronological[index - 1] ? toPostSummary(chronological[index - 1]) : undefined;
  });
  visible.sort((a, b) => {
    if (a.data.pinned !== b.data.pinned) return a.data.pinned ? -1 : 1;
    if (a.data.pinned && b.data.pinned) {
      if (a.data.priority != null && b.data.priority != null)
        return a.data.priority - b.data.priority;
      if (a.data.priority != null) return -1;
      if (b.data.priority != null) return 1;
    }
    return b.data.published.getTime() - a.data.published.getTime();
  });
  return visible;
});

export const getPostByRoute = cache(async (segments: string[]) => {
  const key = decodeURIComponent(segments.join("/")).replace(/^\/+|\/+$/g, "");
  const posts = await getAllPosts();
  return posts.find((post) => {
    const url = post.url.replace(/^\/+|\/+$/g, "");
    return (
      post.slug === key ||
      post.data.alias === key ||
      post.data.permalink === key ||
      url === key ||
      url === `posts/${key}`
    );
  });
});

export const getSpec = cache(async (name: string) => {
  const file = path.join(contentRoot, "spec", `${path.basename(name)}.md`);
  try {
    const parsed = matter(await readFile(file, "utf8"));
    return { body: parsed.content, data: parsed.data };
  } catch (error) {
    console.error(`Failed to load spec page content: ${file}`, error);
    return { body: "", data: {} as Record<string, unknown> };
  }
});

export async function renderMarkdown(
  markdown: string,
  post?: PostEntry
): Promise<RenderedMarkdown> {
  const headings: MarkdownHeading[] = [];
  const slugger = new GithubSlugger();
  const wikiPosts = markdownConfig.wikiLink.enable ? await getAllPosts() : [];
  const processor = unified()
    .use(remarkParse)
    .use(remarkGfm)
    .use(remarkMath)
    .use(remarkDirective)
    .use(remarkAutoImageGrid, markdownConfig.autoImageGrid)
    .use(remarkMizukiDirectives, expressiveCodeConfig)
    .use(remarkWikiLinks, wikiPosts)
    .use(remarkDiagrams, markdownConfig.plantuml)
    .use(() => (tree) => {
      visit(tree, "heading", (node: Heading) => {
        const text = node.children
          .map((child) => ("value" in child && typeof child.value === "string" ? child.value : ""))
          .join("")
          .trim();
        headings.push({ depth: node.depth, slug: slugger.slug(text), text });
      });
      visit(tree, "image", (node: Image) => {
        if (post && typeof node.url === "string")
          node.url = publicPostImage(node.url, post.slug) ?? node.url;
      });
    })
    .use(remarkRehype, { allowDangerousHtml: true })
    .use(rehypeRaw)
    .use(rehypeSlug)
    .use(rehypeAutolinkHeadings, {
      behavior: "append",
      content: { type: "text", value: "#" },
      properties: { className: ["anchor"] },
    })
    .use(rehypeKatex)
    .use(rehypeHighlight)
    // 教程正文应完整展示；保留手动折叠能力和规格页原有默认设置。
    .use(
      rehypeExpressiveCode,
      post
        ? {
            ...expressiveCodeConfig,
            collapsible: { ...expressiveCodeConfig.collapsible, defaultCollapsed: false },
          }
        : expressiveCodeConfig
    )
    .use(rehypeMizukiComponents)
    .use(rehypeImageLinks)
    .use(rehypeStringify, { allowDangerousHtml: true });
  const rendered = await processor.process(markdown);
  return { html: String(rendered), headings };
}

export function toPostSummary(post: PostEntry): PostSummary {
  return {
    id: post.id,
    slug: post.slug,
    data: {
      title: post.data.title,
      published: post.data.published,
      updated: post.data.updated,
      draft: post.data.draft,
      description: post.data.description,
      image: post.data.image,
      tags: post.data.tags,
      category: post.data.category,
      lang: post.data.lang,
      pinned: post.data.pinned,
      comment: post.data.comment,
      priority: post.data.priority,
      author: post.data.author,
      sourceLink: post.data.sourceLink,
      licenseName: post.data.licenseName,
      licenseUrl: post.data.licenseUrl,
      encrypted: post.data.encrypted,
      hideHomeContent: post.data.hideHomeContent,
      alias: post.data.alias,
      permalink: post.data.permalink,
      permalinkId: post.data.permalinkId,
    },
    url: post.url,
    cover: post.cover,
    words: post.words,
    minutes: post.minutes,
  };
}

export async function categoryList() {
  const counts = new Map<string, number>();
  for (const post of await getAllPosts())
    counts.set(
      post.data.category || "Uncategorized",
      (counts.get(post.data.category || "Uncategorized") ?? 0) + 1
    );
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({ name, count }));
}

export async function tagList() {
  const counts = new Map<string, number>();
  for (const post of await getAllPosts())
    for (const tag of post.data.tags) counts.set(tag, (counts.get(tag) ?? 0) + 1);
  return [...counts]
    .sort(([a], [b]) => a.localeCompare(b))
    .map(([name, count]) => ({ name, count }));
}
