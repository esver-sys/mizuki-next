import Link from "next/link";
import { Folder, HeartPulse, Tags as TagsIcon, Text, Timer } from "lucide-react";
import { announcementConfig, profileConfig, siteConfig } from "@/config";
import { categoryList, getAllPosts, tagList } from "@/lib/content";
import type { MarkdownHeading } from "@/lib/content-types";
import { Icon } from "@/components/ui/Icon";
import { Typewriter } from "@/components/features/Typewriter";
import { Announcement } from "./client-widgets";
import { MusicWidget } from "./MusicPlayer";

export async function LeftSidebar({ headings = [] }: { headings?: MarkdownHeading[] }) {
  const tags = await tagList();
  return (
    <aside
      id="sidebar"
      className="row-start-1 row-end-2 hidden w-full flex-col gap-4 self-start md:col-start-1 md:flex lg:row-end-auto"
    >
      <Profile />
      <Announcement config={announcementConfig} />
      <Widget title="Tags" icon="material-symbols:label-outline">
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
      {headings.length > 0 && <TableOfContents headings={headings} />}
    </aside>
  );
}

export async function RightSidebar() {
  const [posts, categories, tags] = await Promise.all([getAllPosts(), categoryList(), tagList()]);
  const totalWords = posts.reduce((sum, post) => sum + post.words, 0);
  const start = new Date(siteConfig.siteStartDate ?? "2025-01-01");
  const days = Math.max(0, Math.ceil((Date.now() - start.getTime()) / 86_400_000));
  const latest = posts.reduce((date, post) => Math.max(date, post.data.published.getTime()), 0);
  const last = Math.max(0, Math.floor((Date.now() - latest) / 86_400_000));
  return (
    <aside
      id="right-sidebar"
      className="col-start-3 row-start-1 hidden w-full flex-col gap-4 self-start lg:flex"
    >
      <Widget title="Site Statistics" icon="material-symbols:monitoring">
        <div className="flex flex-col gap-1">
          <Stat icon={<Text size={18} />} name="Posts" value={posts.length} />
          <Stat icon={<Folder size={18} />} name="Categories" value={categories.length} />
          <Stat icon={<TagsIcon size={18} />} name="Tags" value={tags.length} />
          <Stat icon={<Text size={18} />} name="Total Words" value={totalWords.toLocaleString()} />
          <Stat icon={<Timer size={18} />} name="Running Days" value={`${days} days`} />
          <Stat icon={<HeartPulse size={18} />} name="Last Activity" value={`${last} days ago`} />
        </div>
      </Widget>
      <CalendarWidget />
      <Widget title="Categories" icon="material-symbols:folder-outline">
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
        aria-label="Go to About Page"
        href="/about/"
        className="group relative mx-auto mt-1 mb-3 block max-w-48 overflow-hidden rounded-xl active:scale-95 lg:mx-0 lg:mt-0 lg:max-w-none"
      >
        <div className="absolute z-10 flex h-full w-full items-center justify-center transition group-hover:bg-black/30">
          <Icon
            icon="fa7-regular:address-card"
            className="scale-90 text-5xl text-white opacity-0 transition group-hover:scale-100 group-hover:opacity-100"
          />
        </div>
        <img
          src={`/${profileConfig.avatar ?? "assets/images/avatar.webp"}`}
          alt="Profile of the author"
          className="h-full w-full object-cover"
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

function Stat({
  icon,
  name,
  value,
}: {
  icon: React.ReactNode;
  name: string;
  value: React.ReactNode;
}) {
  return (
    <div className="flex items-center justify-between px-2 py-2">
      <div className="flex min-w-0 items-center gap-2.5 text-sm font-medium">
        <span className="shrink-0 text-[var(--primary)]">{icon}</span>
        <span>{name}</span>
      </div>
      <strong className="ml-3 shrink-0">{value}</strong>
    </div>
  );
}

function CalendarWidget() {
  const today = new Date();
  const year = today.getFullYear(),
    month = today.getMonth();
  const start = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
  return (
    <Widget>
      <div className="mb-3 flex items-center justify-between font-bold">
        <span>{today.toLocaleString("en", { month: "long" })}</span>
        <span>{year}</span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {["M", "T", "W", "T", "F", "S", "S"].map((day, index) => (
          <span key={`${day}-${index}`} className="text-50 py-1">
            {day}
          </span>
        ))}
        {Array.from({ length: start }).map((_, index) => (
          <span key={`e-${index}`} />
        ))}
        {Array.from({ length: count }, (_, index) => index + 1).map((day) => (
          <span
            key={day}
            className={`rounded-md py-1.5 ${day === today.getDate() ? "bg-[var(--primary)] text-white" : "hover:bg-[var(--btn-plain-bg-hover)]"}`}
          >
            {day}
          </span>
        ))}
      </div>
    </Widget>
  );
}

export function TableOfContents({ headings }: { headings: MarkdownHeading[] }) {
  return (
    <Widget title="Table of Contents" icon="material-symbols:toc">
      {" "}
      <nav aria-label="Table of contents" className="max-h-80 overflow-y-auto">
        {headings
          .filter((heading) => heading.depth <= 3)
          .map((heading) => (
            <a
              key={heading.slug}
              href={`#${heading.slug}`}
              className="floating-toc-item"
              style={{ paddingLeft: `${(heading.depth - 1) * 0.75 + 0.5}rem` }}
            >
              <span
                className={heading.depth === 2 ? "floating-toc-dot" : "floating-toc-dot-small"}
              />
              <span className="floating-toc-text">{heading.text}</span>
            </a>
          ))}
      </nav>
    </Widget>
  );
}
