import Link from "next/link";
import {
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  FileText,
  Folder,
  LockKeyhole,
  Pin,
} from "lucide-react";
import type { PostSummary } from "@/lib/content-types";
import { categoryList } from "@/lib/content";
import { siteConfig } from "@/config";
import { SiteImage } from "@/components/ui/SiteImage";

export async function CategoryBar({ active }: { active?: string }) {
  const categories = await categoryList();
  const total = categories.reduce((sum, category) => sum + category.count, 0);
  return (
    <div className="card-base category-bar onload-animation mb-4 p-3">
      <div className="hide-scrollbar flex gap-2 overflow-x-auto">
        <Link
          href="/"
          aria-label="Home"
          className={`category-pill flex shrink-0 items-center justify-center rounded-lg border px-2 py-1 text-sm ${!active ? "active" : ""}`}
        >
          ⌂
        </Link>
        <Link
          href="/archive/"
          className="category-pill flex shrink-0 items-center rounded-lg border px-3 py-1 text-sm"
        >
          Archive <span className="ml-1 text-xs opacity-60">{total}</span>
        </Link>
        <span className="w-px shrink-0 bg-[var(--line-divider)]" />
        {categories.map((category) => (
          <Link
            key={category.name}
            href={`/archive/?category=${encodeURIComponent(category.name)}`}
            className={`category-pill flex shrink-0 items-center rounded-lg border px-3 py-1 text-sm ${active === category.name ? "active" : ""}`}
          >
            {category.name}
            <span className="ml-1 text-xs opacity-60">{category.count}</span>
          </Link>
        ))}
      </div>
    </div>
  );
}

export function PostList({ posts }: { posts: PostSummary[] }) {
  return (
    <div id="post-list-container" className="post-list-container list-mode flex flex-col gap-4">
      {posts.map((post, index) => (
        <PostCard key={post.slug} post={post} index={index} />
      ))}
    </div>
  );
}

export function PostCard({ post, index }: { post: PostSummary; index: number }) {
  const hidden = post.data.encrypted;
  return (
    <article
      className="card-base post-card-item relative flex w-full flex-col-reverse overflow-hidden rounded-[var(--radius-large)] md:flex-col"
      style={{ animationDelay: `calc(var(--content-delay) + ${index * 50}ms)` }}
    >
      <div
        className={`post-card-content relative pt-6 pr-6 pb-6 pl-6 md:pt-7 md:pr-2 md:pl-9 ${post.cover ? "w-full md:w-[calc(72%-0.75rem)]" : "w-full md:w-[calc(100%-4rem)]"}`}
      >
        <Link
          href={post.url}
          className="post-card-title group text-90 mb-3 block w-full text-2xl font-bold [overflow-wrap:anywhere] transition before:absolute before:top-[2.1rem] before:left-[1.125rem] before:hidden before:h-5 before:w-1 before:rounded-md before:bg-[var(--primary)] hover:text-[var(--primary)] min-[1024px]:text-3xl min-[1024px]:before:top-[2.2rem] md:before:block"
        >
          {post.data.pinned && (
            <Pin
              className="mr-2 inline -translate-y-0.5 text-[var(--primary)]"
              size={23}
              fill="currentColor"
            />
          )}
          {post.data.title}
          {post.data.encrypted && <LockKeyhole className="ml-2 inline align-middle" size={21} />}
          <ChevronRight className="ml-1 inline text-[var(--primary)] opacity-0 transition group-hover:translate-x-1 group-hover:opacity-100" />
        </Link>
        <PostMeta post={post} compact />
        <p className="description text-75 mb-3.5 pr-4 [overflow-wrap:anywhere]">
          {hidden ? "This content is password protected." : post.data.description || excerpt(post)}
        </p>
        <div className="mt-2 flex flex-wrap gap-2">
          {post.data.tags.map((tag) => (
            <Link
              key={tag}
              href={`/archive/?tag=${encodeURIComponent(tag)}`}
              className={`post-tag rounded-lg px-2 py-1 text-xs ${siteConfig.tagStyle?.useNewStyle ? "post-tag-new" : "post-tag-classic"}`}
            >
              # {tag}
            </Link>
          ))}
        </div>
      </div>
      {post.cover ? (
        <Link
          href={post.url}
          aria-label={post.data.title}
          className="post-card-cover group relative mx-4 mt-4 -mb-2 h-[20vh] max-h-[20vh] overflow-hidden rounded-xl active:scale-95 md:absolute md:top-3 md:right-3 md:bottom-3 md:mx-0 md:mt-0 md:mb-0 md:h-auto md:max-h-none md:w-[28%]"
        >
          <span className="pointer-events-none absolute z-10 h-full w-full transition group-hover:bg-black/30" />
          <SiteImage
            fill
            src={post.cover}
            alt=""
            sizes="(min-width: 768px) 28vw, 100vw"
            className="object-cover"
          />
        </Link>
      ) : (
        <Link
          href={post.url}
          aria-label={post.data.title}
          className="post-card-enter btn-regular absolute top-3 right-3 bottom-3 hidden w-13 items-center justify-center rounded-xl md:flex"
        >
          <ChevronRight className="text-[var(--primary)]" size={34} />
        </Link>
      )}
    </article>
  );
}

export function PostMeta({ post, compact = false }: { post: PostSummary; compact?: boolean }) {
  return (
    <div
      className={`post-meta text-50 mb-4 flex flex-wrap items-center gap-x-3 gap-y-2 text-sm ${compact ? "" : "md:text-base"}`}
    >
      <span className="inline-flex items-center gap-1.5">
        <CalendarDays size={16} className="text-[var(--primary)]" />
        <time dateTime={post.data.published.toISOString()}>
          {post.data.published.toISOString().slice(0, 10)}
        </time>
      </span>
      {post.data.category && (
        <Link
          href={`/archive/?category=${encodeURIComponent(post.data.category)}`}
          className="inline-flex items-center gap-1.5 hover:text-[var(--primary)]"
        >
          <Folder size={16} className="text-[var(--primary)]" />
          <span className="text-sm">{post.data.category}</span>
        </Link>
      )}
      <span className="inline-flex items-center gap-1.5">
        <FileText size={16} className="text-[var(--primary)]" />
        {post.words.toLocaleString()} words
      </span>
      <span>{post.minutes} min read</span>
    </div>
  );
}

export function Pagination({ current, pages }: { current: number; pages: number }) {
  if (pages <= 1) return null;
  const href = (page: number) => (page === 1 ? "/" : `/${page}/`);
  return (
    <nav
      className="mx-auto mt-6 flex flex-wrap items-center justify-center gap-2"
      aria-label="Pagination"
    >
      {current > 1 && (
        <Link
          href={href(current - 1)}
          className="btn-card flex h-10 w-10 items-center justify-center rounded-lg"
          aria-label="Previous page"
        >
          <ChevronLeft size={18} />
        </Link>
      )}
      {Array.from({ length: pages }, (_, index) => index + 1).map((page) => (
        <Link
          key={page}
          href={href(page)}
          aria-current={page === current ? "page" : undefined}
          className={`flex h-10 min-w-10 items-center justify-center rounded-lg px-3 font-medium ${page === current ? "bg-[var(--primary)] text-white" : "btn-card"}`}
        >
          {page}
        </Link>
      ))}
      {current < pages && (
        <Link
          href={href(current + 1)}
          className="btn-card flex h-10 w-10 items-center justify-center rounded-lg"
          aria-label="Next page"
        >
          <ChevronRight size={18} />
        </Link>
      )}
    </nav>
  );
}

function excerpt(post: PostSummary) {
  return post.data.encrypted
    ? "This content is password protected."
    : "Read the full article for details.";
}
