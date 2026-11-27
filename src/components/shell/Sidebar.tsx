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
      className="hidden w-full gap-4 self-start min-[1024px]:row-start-1 min-[1024px]:flex min-[1024px]:flex-col md:col-start-1 md:row-start-2 md:grid md:grid-cols-2 md:items-start"
    >
      <Profile />
      <div className="flex flex-col gap-4 min-[1024px]:contents">
        <Announcement config={announcementConfig} />
        <Widget title={i18n(I18nKey.tags)} icon="material-symbols:label-outline">
          <div className="flex flex-wrap gap-2">
            {tags.map((tag) => (
              <Link
                key={tag.name}
                href={`/archive/?tag=${encodeURIComponent(tag.name)}`}
                className="btn-regular rounded-lg px-2.5 py-1.5 text-xs"
              >
                {tag.name}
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
      <CalendarWidget />
      <Widget title={i18n(I18nKey.categories)} icon="material-symbols:folder-outline">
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
  return (
    <div className="card-base onload-animation p-3">
      <Link
        aria-label="Back to Home"
        href="/"
        className="group relative mx-auto mt-1 mb-3 block aspect-square w-full max-w-48 overflow-hidden rounded-xl active:scale-95 lg:mx-0 lg:mt-0 lg:max-w-none"
      >
        <div className="absolute z-10 flex h-full w-full items-center justify-center transition group-hover:bg-black/30">
          <Icon
            icon="fa7-regular:address-card"
            className="scale-90 text-5xl text-white opacity-0 transition group-hover:scale-100 group-hover:opacity-100"
          />
        </div>
        <SiteImage
          fill
          src={`/${profileConfig.avatar ?? "assets/images/avatar.webp"}`}
          alt="Profile of the author"
          sizes="(min-width: 768px) 18rem, 100vw"
          className="object-cover"
        />
      </Link>
      <div className="px-2">
        <div className="mb-1 text-center text-xl font-bold">{profileConfig.name}</div>
        <div className="mx-auto mb-2 h-1 w-5 rounded-full bg-[var(--primary)]" />
        <div className="mb-2.5 min-h-6 text-center text-neutral-400">
          <Typewriter text={profileConfig.bio ?? ""} speed={profileConfig.typewriter?.speed} />
        </div>
        <div className="mb-1 flex flex-wrap justify-center gap-2">
          {profileConfig.links.map((link) => (
            <a
              key={link.name}
              href={link.url}
              target="_blank"
              rel="me noopener noreferrer"
              aria-label={link.name}
              className="btn-regular flex h-10 w-10 items-center justify-center rounded-lg active:scale-90"
            >
              <Icon icon={link.icon} className="text-2xl" />
            </a>
          ))}
        </div>
      </div>
    </div>
  );
}

function Widget({
  title,
  icon,
  children,
}: {
  title?: string;
  icon?: string;
  children: React.ReactNode;
}) {
  return (
    <section className="card-base onload-animation p-4">
      <header className="mb-3 flex items-center gap-2 font-bold">
        {icon && <Icon icon={icon} className="text-xl text-[var(--primary)]" />}
        <span>{title}</span>
      </header>
      {children}
    </section>
  );
}
