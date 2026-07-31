import Link from "next/link";
import { ChevronLeft, ChevronRight, ExternalLink, Heart, Scale } from "lucide-react";
import {
  commentConfig,
  licenseConfig,
  profileConfig,
  relatedPostsConfig,
  shareConfig,
  siteConfig,
} from "@/config";
import { getAllPosts, renderMarkdown, toPostSummary } from "@/lib/content";
import { encryptContent } from "@/lib/encryption";
import type { PostEntry } from "@/lib/content-types";
import { EncryptedContent } from "./EncryptedContent";
import { PostMeta, PostList } from "./PostList";
import { ShareButton, Comments } from "./post-client";

export async function PostArticle({ post }: { post: PostEntry }) {
  const rendered = await renderMarkdown(post.body, post);
  const encrypted =
    post.data.encrypted && post.data.password
      ? encryptContent(rendered.html, post.data.password)
      : "";
  const all = await getAllPosts();
  const related = all
    .filter((candidate) => candidate.slug !== post.slug && !candidate.data.encrypted)
    .map((candidate) => ({
      candidate,
      score:
        candidate.data.tags.filter((tag) => post.data.tags.includes(tag)).length * 2 +
        (candidate.data.category && candidate.data.category === post.data.category ? 1 : 0),
    }))
    .sort(
      (a, b) =>
        b.score - a.score ||
        b.candidate.data.published.getTime() - a.candidate.data.published.getTime()
    )
    .slice(0, relatedPostsConfig.maxCount)
    .map(({ candidate }) => toPostSummary(candidate));
  const jsonLd = {
    "@context": "https://schema.org",
    "@type": "BlogPosting",
    headline: post.data.title,
    description: post.data.description || post.data.title,
    keywords: post.data.tags,
    author: { "@type": "Person", name: profileConfig.name, url: siteConfig.siteURL },
    datePublished: post.data.published.toISOString(),
    dateModified: (post.data.updated ?? post.data.published).toISOString(),
    inLanguage: (post.data.lang || siteConfig.lang).replace("_", "-"),
    mainEntityOfPage: new URL(post.url, siteConfig.siteURL).toString(),
    image: post.cover ? new URL(post.cover, siteConfig.siteURL).toString() : undefined,
  };
  return (
    <>
      <script
        type="application/ld+json"
        dangerouslySetInnerHTML={{ __html: JSON.stringify(jsonLd).replace(/</g, "\\u003c") }}
      />
      <article className="card-base overflow-hidden">
        <header className="px-6 pt-7 pb-5 sm:px-9">
          <h1 className="text-90 mb-4 text-3xl leading-tight font-bold sm:text-4xl">
            {post.data.title}
          </h1>
          <PostMeta post={post} />
          {post.data.tags.length > 0 && (
            <div className="flex flex-wrap gap-2">
              {post.data.tags.map((tag) => (
                <Link
                  key={tag}
                  href={`/archive/?tag=${encodeURIComponent(tag)}`}
                  className="btn-regular rounded-lg px-2.5 py-1 text-xs"
                >
                  # {tag}
                </Link>
              ))}
            </div>
          )}
        </header>
        {siteConfig.showCoverInContent && post.cover && !post.data.encrypted && (
          <div id="post-cover" className="mx-6 mb-6 overflow-hidden rounded-xl sm:mx-9">
            <img
              src={post.cover}
              alt={`Cover for ${post.data.title}`}
              className="max-h-[32rem] w-full object-cover"
            />
          </div>
        )}
        <div className="px-6 pb-8 sm:px-9">
          {encrypted ? (
            <EncryptedContent payload={encrypted} hint={post.data.passwordHint} />
          ) : (
            <div className="markdown-shell">
              <div className="custom-md" dangerouslySetInnerHTML={{ __html: rendered.html }} />
            </div>
          )}
          {!encrypted && (
            <>
              <LicenseBlock post={post} />
              <PostNavigation post={post} />
              {shareConfig.enable && (
                <ShareButton
                  title={post.data.title}
                  url={new URL(post.url, siteConfig.siteURL).toString()}
                />
              )}
            </>
          )}
        </div>
      </article>
      {!encrypted && relatedPostsConfig.enable && related.length > 0 && (
        <section className="mt-4">
          <div className="text-90 mb-3 flex items-center gap-2 px-2 font-bold">
            <Heart size={18} className="text-[var(--primary)]" />
            相关文章
          </div>
          <PostList posts={related} />
        </section>
      )}
      {post.data.comment && <Comments path={post.url} config={commentConfig} />}
    </>
  );
}

function LicenseBlock({ post }: { post: PostEntry }) {
  if (!licenseConfig.enable && !post.data.licenseName) return null;
  const name = post.data.licenseName || licenseConfig.name,
    url = post.data.licenseUrl || licenseConfig.url;
  return (
    <div className="mt-10 rounded-xl bg-[var(--license-block-bg)] p-5">
      <div className="flex items-start gap-3">
        <Scale className="mt-0.5 shrink-0 text-[var(--primary)]" size={21} />
        <div>
          <div className="font-bold">{post.data.title}</div>
          <div className="text-50 mt-1 text-sm">作者：{post.data.author || profileConfig.name}</div>
          <a
            href={url}
            target="_blank"
            rel="license noopener noreferrer"
            className="mt-2 inline-flex items-center gap-1 text-sm text-[var(--primary)] hover:underline"
          >
            {name}
            <ExternalLink size={13} />
          </a>
          {post.data.sourceLink && (
            <a
              href={post.data.sourceLink}
              target="_blank"
              rel="noopener noreferrer"
              className="ml-3 inline-flex items-center gap-1 text-sm text-[var(--primary)]"
            >
              出处
              <ExternalLink size={13} />
            </a>
          )}
        </div>
      </div>
    </div>
  );
}

function PostNavigation({ post }: { post: PostEntry }) {
  return (
    <nav className="mt-6 grid grid-cols-1 gap-3 sm:grid-cols-2" aria-label="Post navigation">
      {post.prev ? (
        <Link href={post.prev.url} className="btn-card group rounded-xl p-4 text-left">
          <span className="text-50 mb-1 flex items-center gap-1 text-xs">
            <ChevronLeft size={14} />
            上一篇
          </span>
          <span className="line-clamp-2 font-bold group-hover:text-[var(--primary)]">
            {post.prev.data.title}
          </span>
        </Link>
      ) : (
        <span />
      )}
      {post.next && (
        <Link href={post.next.url} className="btn-card group rounded-xl p-4 text-right">
          <span className="text-50 mb-1 flex items-center justify-end gap-1 text-xs">
            下一篇
            <ChevronRight size={14} />
          </span>
          <span className="line-clamp-2 font-bold group-hover:text-[var(--primary)]">
            {post.next.data.title}
          </span>
        </Link>
      )}
    </nav>
  );
}
