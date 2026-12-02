import Link from "next/link";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { announcementConfig, profileConfig, siteConfig } from "@/config";
import { categoryList, getAllPosts, tagList } from "@/lib/content";
import type { MarkdownHeading } from "@/lib/content-types";
import { Icon } from "@/components/ui/Icon";
import { SiteImage } from "@/components/ui/SiteImage";
import { Typewriter } from "@/components/features/Typewriter";
import { Announcement } from "./client-widgets";
import { MusicWidget } from "./MusicPlayer";
import { CalendarWidget, SiteStats } from "./SidebarTimeWidgets";
import { TableOfContents } from "./TableOfContents";

export async function LeftSidebar({ headings = [] }: { headings?: MarkdownHeading[] }) {
  const tags = await tagList();
  return (
    <aside
      id="sidebar"
      className="hidden w-full gap-4 self-start min-[1024px]:row-start-1 min-[1024px]:flex min-[1024px]:flex-col min-[1024px]:items-stretch md:col-start-1 md:row-start-2 md:grid md:grid-cols-2 md:items-start"
    >
      <Profile />
      <div className="flex w-full flex-col gap-4 min-[1024px]:contents">
        <Announcement config={announcementConfig} />
        <Widget
          title={i18n(I18nKey.tags)}
          icon="material-symbols:label-outline"
          count={tags.length}
        >
          <div className="flex flex-wrap gap-1.5">
            {tags.map((tag) => (
              <Link
                key={tag.name}
                href={`/archive/?tag=${encodeURIComponent(tag.name)}`}
                className="group inline-flex items-center gap-1.5 rounded-lg border border-transparent bg-[var(--btn-regular-bg)] px-2.5 py-1.5 text-xs font-medium text-[var(--btn-content)] transition-all duration-150 hover:-translate-y-0.5 hover:border-[var(--primary)]/35 hover:text-[var(--primary)] dark:text-white/80 dark:hover:text-[var(--primary)]"
              >
                <span className="opacity-45 transition-opacity group-hover:opacity-80">#</span>
                <span>{tag.name}</span>
                <span className="py-0.2 rounded bg-[var(--card-bg)]/80 px-1.5 text-[10px] font-semibold text-[var(--content-meta)]">
                  {tag.count}
                </span>
              </Link>
            ))}
          </div>
        </Widget>
      </div>
      <TableOfContents headings={headings} />
    </aside>
  );
}

export async function RightSidebar() {
  const [posts, categories, tags] = await Promise.all([getAllPosts(), categoryList(), tagList()]);
  const totalWords = posts.reduce((sum, post) => sum + post.words, 0);
  const latest = posts.reduce((date, post) => Math.max(date, post.data.published.getTime()), 0);
  const calendarPosts = posts
    .filter((post) => !post.data.draft)
    .map((post) => ({
      title: post.data.title,
      date: post.data.published.toISOString().slice(0, 10),
      url: post.url,
    }));
  return (
    <aside
      id="right-sidebar"
      className="col-start-3 row-start-1 hidden w-full flex-col gap-4 self-start lg:flex"
    >
      <SiteStats
        postCount={posts.length}
        categoryCount={categories.length}
        tagCount={tags.length}
        totalWords={totalWords}
        siteStart={siteConfig.siteStartDate ?? "2025-01-01"}
        latestPublished={latest}
      />
      <CalendarWidget posts={calendarPosts} />
      <Widget
        title={i18n(I18nKey.categories)}
        icon="material-symbols:folder-outline"
        count={categories.length}
      >
        {categories.map((category) => (
          <Link
            key={category.name}
            href={`/archive/?category=${encodeURIComponent(category.name)}`}
            className="btn-plain mb-1 flex items-center justify-between rounded-lg px-3 py-2"
          >
            <span>{category.name}</span>
            <span className="rounded-md bg-[var(--btn-regular-bg)] px-2 py-0.5 text-xs">
              {category.count}
            </span>
          </Link>
        ))}
      </Widget>
      <MusicWidget />
    </aside>
  );
}

function Profile() {
  const showLinkLabel = profileConfig.links.length <= 2;
  return (
    <section className="card-base onload-animation w-full overflow-hidden">
      <div className="relative h-24 w-full overflow-hidden" aria-hidden="true">
        <SiteImage
          fill
          src="/assets/images/profile-bg.webp"
          alt=""
          sizes="280px"
          className="object-cover object-center"
        />
        <div
          className="absolute inset-0"
          style={{
            background:
              "linear-gradient(to bottom, rgb(0 0 0 / 8%) 0%, color-mix(in oklch, var(--card-bg) 35%, transparent) 62%, var(--card-bg) 100%)",
          }}
        />
      </div>
      <div className="px-4 pb-5">
        <Link
          aria-label="Back to Home"
          href="/"
          className="group relative mx-auto -mt-12 mb-3 block h-24 w-24 overflow-hidden rounded-2xl bg-[var(--card-bg)] shadow-md ring-4 ring-[var(--card-bg)] transition-transform duration-200 hover:scale-[1.03] active:scale-95"
        >
          <div className="absolute inset-0 z-10 flex items-center justify-center transition-colors duration-200 group-hover:bg-black/25">
            <Icon
              icon="fa7-regular:address-card"
              className="scale-90 text-3xl text-white opacity-0 transition-all duration-200 group-hover:scale-100 group-hover:opacity-100"
            />
          </div>
          <SiteImage
            fill
            src={`/${profileConfig.avatar ?? "assets/images/avatar.webp"}`}
            alt="Profile of the author"
            sizes="96px"
            className="object-cover transition-transform duration-300 group-hover:scale-105"
          />
        </Link>
        <div className="text-center">
          <div className="text-lg font-bold tracking-tight">{profileConfig.name}</div>
          <div className="mx-auto my-2 h-1 w-6 rounded-full bg-[var(--primary)]/85" />
          <div className="mb-4 min-h-5 text-xs leading-relaxed text-[var(--content-meta)]">
            <Typewriter text={profileConfig.bio ?? ""} speed={profileConfig.typewriter?.speed} />
          </div>
          {profileConfig.links.length > 0 && (
            <div className="flex flex-wrap justify-center gap-2">
              {profileConfig.links.map((link) => (
                <a
                  key={link.name}
                  href={link.url}
                  target="_blank"
                  rel="me noopener noreferrer"
                  aria-label={link.name}
                  className={
                    showLinkLabel
                      ? "btn-regular inline-flex h-9 items-center justify-center gap-2 rounded-xl px-4 text-xs font-semibold transition-all duration-150 hover:-translate-y-0.5 hover:text-[var(--primary)] active:scale-95"
                      : "btn-regular flex h-9 w-9 items-center justify-center rounded-xl transition-all duration-150 hover:-translate-y-0.5 hover:text-[var(--primary)] active:scale-95"
                  }
                >
                  <Icon icon={link.icon} className={showLinkLabel ? "text-base" : "text-xl"} />
                  {showLinkLabel && <span>{link.name}</span>}
                </a>
              ))}
            </div>
          )}
        </div>
      </div>
    </section>
  );
}

function Widget({
  title,
  icon,
  count,
  children,
}: {
  title?: string;
  icon?: string;
  count?: number;
  children: React.ReactNode;
}) {
  return (
    <section className="card-base onload-animation w-full p-4">
      <header className="mb-3 flex items-center justify-between gap-2">
        <div className="flex items-center gap-2 font-bold">
          {icon && (
            <span className="flex h-7 w-7 shrink-0 items-center justify-center rounded-lg bg-[var(--btn-regular-bg)] text-[var(--primary)]">
              <Icon icon={icon} className="text-base" />
            </span>
          )}
          <span className="text-sm font-bold">{title}</span>
        </div>
        {count != null && (
          <span className="rounded-full bg-[var(--btn-regular-bg)] px-2 py-0.5 text-[11px] font-semibold text-[var(--content-meta)]">
            {count}
          </span>
        )}
      </header>
      {children}
    </section>
  );
}
