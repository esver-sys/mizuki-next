import Link from "next/link";
import { SiteImage } from "@/components/ui/SiteImage";
import {
  ArrowLeft,
  ArrowRight,
  CalendarDays,
  CheckCircle2,
  Clock3,
  ExternalLink,
  LockKeyhole,
  MapPin,
  Settings2,
  Star,
} from "lucide-react";
import type { ReactNode } from "react";
import { Icon } from "@/components/ui/Icon";
import { PageHeader } from "@/components/ui/PageHeader";
import type { AnimeItem } from "@/data/anime";
import type { AITool } from "@/data/ai-tools";
import { getLocaleString } from "@/data/ai-tools";
import type { Device } from "@/data/devices";
import type { DiaryItem } from "@/data/diary";
import type { FriendItem } from "@/data/friends";
import type { Project } from "@/data/projects";
import type { Skill } from "@/data/skills";
import type { TimelineItem } from "@/data/timeline";
import type { Tool } from "@/data/tools";
import type { AlbumGroup } from "@/types/album";
import { siteConfig } from "@/config";
import I18nKey, { type I18nKey as I18nKeyType } from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { CopyLinkButton } from "./FilteredCollection";

export function FeaturePageShell({
  title,
  subtitle,
  children,
  className = "",
}: {
  title: string;
  subtitle?: string;
  children: ReactNode;
  className?: string;
}) {
  return (
    <section
      className={`card-base feature-page relative w-full overflow-hidden px-5 py-6 sm:px-7 lg:px-9 ${className}`}
    >
      <PageHeader title={title} subtitle={subtitle} />
      {children}
    </section>
  );
}

export function ProjectCard({ project }: { project: Project }) {
  const status = {
    completed: i18n(I18nKey.projectsCompleted),
    "in-progress": i18n(I18nKey.projectsInProgress),
    planned: i18n(I18nKey.projectsPlanned),
  }[project.status];
  return (
    <article className="feature-card project-card group">
      {project.showImage !== false && project.image && (
        <div className="feature-cover relative aspect-video">
          <SiteImage
            fill
            src={project.image}
            alt={project.title}
            sizes="(min-width: 768px) 50vw, 100vw"
            className="object-cover"
          />
          {project.featured && <Star className="feature-star" size={22} fill="currentColor" />}
        </div>
      )}
      <div className="p-5">
        <div className="mb-3 flex items-center justify-between gap-3">
          <h2>{project.title}</h2>
          <span className="feature-badge">{status}</span>
        </div>
        <p className="feature-description line-clamp-2 min-h-10">{project.description}</p>
        <div className="my-4 flex flex-wrap gap-2">
          {project.techStack.slice(0, 4).map((tech) => (
            <span className="feature-chip" key={tech}>
              {tech}
            </span>
          ))}
          {project.techStack.length > 4 && (
            <span className="feature-chip muted">+{project.techStack.length - 4}</span>
          )}
        </div>
        {(project.visitUrl || project.sourceCode) && (
          <div className="flex gap-2">
            {project.visitUrl && (
              <a
                className="btn-regular flex flex-1 items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
                href={project.visitUrl}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={16} />
                {i18n(I18nKey.projectsVisit)}
              </a>
            )}
            {project.sourceCode && (
              <a
                className="btn-regular flex items-center justify-center gap-2 rounded-lg px-4 py-2 text-sm font-medium"
                href={project.sourceCode}
                target="_blank"
                rel="noopener noreferrer"
              >
                <Icon icon="fa7-brands:github" className="size-4" />
                {!project.visitUrl && i18n(I18nKey.projectsGitHub)}
              </a>
            )}
          </div>
        )}
      </div>
    </article>
  );
}

const levelWidth: Record<Skill["level"], string> = {
  beginner: "40%",
  intermediate: "60%",
  advanced: "80%",
  expert: "100%",
};
const levelLabel: Record<Skill["level"], I18nKeyType> = {
  beginner: I18nKey.skillsBeginner,
  intermediate: I18nKey.skillsIntermediate,
  advanced: I18nKey.skillsAdvanced,
  expert: I18nKey.skillsExpert,
};
export function SkillCard({ skill }: { skill: Skill }) {
  const color = skill.color || "var(--primary)";
  const experience = [
    skill.experience.years ? `${skill.experience.years} years` : "",
    skill.experience.months ? `${skill.experience.months} months` : "",
  ]
    .filter(Boolean)
    .join(" ");
  return (
    <article className="feature-card skill-card group p-5">
      <div className="mb-3 flex items-start gap-4">
        <span className="feature-icon" style={{ color, backgroundColor: `${color}20` }}>
          <Icon icon={skill.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2>{skill.name}</h2>
            <span className="feature-badge">{i18n(levelLabel[skill.level])}</span>
          </div>
          <p className="text-50 text-xs">{experience}</p>
        </div>
      </div>
      <p className="feature-description line-clamp-2 min-h-10">{skill.description}</p>
      <div className="feature-meter mt-3">
        <span style={{ width: levelWidth[skill.level], backgroundColor: color }} />
      </div>
    </article>
  );
}

const timelineLabels: Record<TimelineItem["type"], string> = {
  education: i18n(I18nKey.timelineEducation),
  work: i18n(I18nKey.timelineWork),
  project: i18n(I18nKey.timelineProject),
  achievement: i18n(I18nKey.timelineAchievement),
};
export function TimelineCard({ item }: { item: TimelineItem }) {
  const current = !item.endDate;
  const start = new Date(item.startDate),
    end = item.endDate ? new Date(item.endDate) : new Date();
  const months = Math.max(1, Math.ceil(Math.abs(end.getTime() - start.getTime()) / 2_592_000_000));
  const duration =
    months < 12
      ? `${months} ${i18n(I18nKey.timelineMonths)}`
      : `${Math.floor(months / 12)} ${i18n(I18nKey.timelineYears)}${months % 12 ? ` ${months % 12} ${i18n(I18nKey.timelineMonths)}` : ""}`;
  const month = (value: string) =>
    new Date(value).toLocaleDateString(siteConfig.lang, {
      year: "numeric",
      month: "short",
      timeZone: "UTC",
    });
  return (
    <article className={`timeline-entry ${current ? "is-current" : ""}`}>
      <span
        className="timeline-node"
        style={{ backgroundColor: current ? "#22c55e" : item.color || "var(--primary)" }}
      >
        <Icon icon={item.icon || "material-symbols:event"} />
      </span>
      <div className="feature-card timeline-card group p-5 sm:p-6">
        <div className="mb-3 flex items-start gap-3">
          <span className="feature-icon small" style={{ color: item.color || "var(--primary)" }}>
            <Icon icon={item.icon || "material-symbols:event"} />
          </span>
          <div className="min-w-0 flex-1">
            <div className="flex items-center gap-2">
              <h2>{item.title}</h2>
              {item.featured && (
                <Star size={16} className="text-[var(--primary)]" fill="currentColor" />
              )}
            </div>
            {item.organization && (
              <p className="text-50 text-sm">
                {item.organization}
                {item.position ? ` · ${item.position}` : ""}
              </p>
            )}
          </div>
          <div className="flex shrink-0 flex-wrap justify-end gap-1.5">
            {current && (
              <span className="feature-badge green">{i18n(I18nKey.timelineCurrent)}</span>
            )}
            <span className="feature-badge">{timelineLabels[item.type]}</span>
          </div>
        </div>
        <p className="feature-description mb-4">{item.description}</p>
        {item.skills?.length ? (
          <div className="mb-4 flex flex-wrap gap-2">
            {item.skills.map((skill) => (
              <span className="feature-chip" key={skill}>
                {skill}
              </span>
            ))}
          </div>
        ) : null}
        {item.achievements?.length ? (
          <div className="mb-4">
            <h3 className="text-50 mb-2 text-xs font-semibold uppercase">
              {i18n(I18nKey.timelineAchievements)}
            </h3>
            <ul className="space-y-1.5">
              {item.achievements.map((achievement) => (
                <li className="text-70 flex items-start gap-2 text-sm" key={achievement}>
                  <CheckCircle2 size={16} className="mt-0.5 shrink-0 text-green-500" />
                  {achievement}
                </li>
              ))}
            </ul>
          </div>
        ) : null}
        <div className="feature-meta border-t border-[var(--line-divider)] pt-3">
          <span>
            <CalendarDays size={14} />
            {month(item.startDate)} -{" "}
            {item.endDate ? month(item.endDate) : i18n(I18nKey.timelinePresent)}
          </span>
          <span>
            <Clock3 size={14} />
            {duration}
          </span>
          {item.location && (
            <span>
              <MapPin size={14} />
              {item.location}
            </span>
          )}
        </div>
        {item.links?.length ? (
          <div className="mt-3 flex flex-wrap gap-2">
            {item.links.map((link) => (
              <a
                className="btn-regular flex items-center gap-1.5 rounded-lg px-3 py-1.5 text-xs font-medium"
                href={link.url}
                key={link.url}
                target="_blank"
                rel="noopener noreferrer"
              >
                <ExternalLink size={14} />
                {link.name}
              </a>
            ))}
          </div>
        ) : null}
      </div>
    </article>
  );
}

export function FriendCard({ friend }: { friend: FriendItem }) {
  const hostname = new URL(friend.siteurl).hostname;
  return (
    <article className="feature-card friend-card group p-6">
      <div className="mb-4 flex items-start gap-4">
        <span className="relative h-16 w-16 shrink-0 overflow-hidden rounded-xl bg-[var(--btn-regular-bg)]">
          <SiteImage
            fill
            src={friend.imgurl}
            alt={friend.title}
            sizes="64px"
            className="object-cover transition-transform duration-300 group-hover:scale-110"
          />
        </span>
        <div className="min-w-0 flex-1">
          <h2 className="text-xl">{friend.title}</h2>
          <a
            className="text-50 block truncate text-xs hover:text-[var(--primary)]"
            href={friend.siteurl}
            target="_blank"
            rel="noopener noreferrer"
          >
            {hostname}
          </a>
        </div>
      </div>
      <p className="feature-description mb-4 line-clamp-2 min-h-10">{friend.desc}</p>
      <div className="mb-4 flex flex-wrap gap-2">
        {friend.tags.map((tag) => (
          <span className="feature-chip" key={tag}>
            {tag}
          </span>
        ))}
      </div>
      <div className="flex gap-2">
        <a
          className="flex h-10 flex-1 items-center justify-center gap-2 rounded-lg bg-[var(--primary)] px-4 text-sm font-medium whitespace-nowrap text-white"
          href={friend.siteurl}
          target="_blank"
          rel="noopener noreferrer"
        >
          <ExternalLink size={16} className="shrink-0" />
          {i18n(I18nKey.friendsVisit)}
        </a>
        <CopyLinkButton
          url={friend.siteurl}
          label={i18n(I18nKey.friendsCopyLink)}
          successLabel={i18n(I18nKey.friendsCopySuccess)}
        />
      </div>
    </article>
  );
}

export function DeviceCard({ device, index }: { device: Device; index: number }) {
  return (
    <a
      href={device.link}
      target="_blank"
      rel="noopener noreferrer"
      className="feature-card device-card group block"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="p-6 pb-0">
        <div className="relative flex h-48 items-center justify-center overflow-hidden rounded-lg bg-[var(--btn-regular-bg)]">
          <SiteImage
            fill
            src={device.image}
            alt={device.name}
            sizes="(min-width: 768px) 24rem, 100vw"
            className="z-10 object-contain drop-shadow-md transition-transform duration-500 group-hover:scale-110"
          />
        </div>
      </div>
      <div className="p-6 pt-4">
        <div className="mb-3 flex items-start justify-between">
          <h2>{device.name}</h2>
          <ExternalLink
            size={19}
            className="text-[var(--primary)] opacity-0 transition-opacity group-hover:opacity-100"
          />
        </div>
        <span className="text-70 mb-3 inline-flex items-center gap-2 rounded-full bg-[var(--btn-regular-bg)] px-3 py-1 text-sm">
          <Settings2 size={15} className="shrink-0" />
          {device.specs}
        </span>
        <p className="feature-description line-clamp-2">{device.description}</p>
        <div className="mt-4 flex items-center justify-between border-t border-dashed border-[var(--line-divider)] pt-3 text-sm font-medium text-[var(--primary)] opacity-0 transition-opacity group-hover:opacity-100">
          <span>{i18n(I18nKey.devicesViewDetails)}</span>
          <ArrowRight size={18} />
        </div>
      </div>
    </a>
  );
}

const frequencyWidth: Record<AITool["frequency"], string> = {
  daily: "100%",
  weekly: "70%",
  occasional: "40%",
  experimental: "20%",
};
const frequencyLabel: Record<AITool["frequency"], I18nKeyType> = {
  daily: I18nKey.aiToolsFrequencyDaily,
  weekly: I18nKey.aiToolsFrequencyWeekly,
  occasional: I18nKey.aiToolsFrequencyOccasional,
  experimental: I18nKey.aiToolsFrequencyExperimental,
};
export function AIToolCard({ tool }: { tool: AITool }) {
  const color = tool.color || "var(--primary)";
  return (
    <article className="feature-card ai-tool-card group p-5">
      <div className="mb-3 flex items-start gap-4">
        <span
          className="feature-icon"
          style={{
            color,
            backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)`,
          }}
        >
          {tool.iconImage ? (
            <img
              src={tool.iconImage}
              alt=""
              aria-hidden="true"
              className={
                tool.iconMonochrome ? "size-7 object-contain dark:invert" : "size-7 object-contain"
              }
            />
          ) : (
            <Icon icon={tool.icon} />
          )}
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2>{tool.name}</h2>
            <span className="feature-badge">{i18n(frequencyLabel[tool.frequency])}</span>
          </div>
          {tool.usage && (
            <p className="text-50 line-clamp-1 text-xs">
              {getLocaleString(tool.usage, siteConfig.lang)}
            </p>
          )}
        </div>
      </div>
      <p className="feature-description line-clamp-2 min-h-10">
        {getLocaleString(tool.description, siteConfig.lang)}
      </p>
      {tool.tags?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tool.tags.map((tag) => (
            <span className="feature-chip muted" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      <div className="feature-meter mt-3">
        <span style={{ width: frequencyWidth[tool.frequency], backgroundColor: color }} />
      </div>
      {tool.url && (
        <a
          href={tool.url}
          target="_blank"
          rel="noopener noreferrer"
          className="mt-3 inline-flex items-center gap-1 text-xs text-[var(--primary)] hover:underline"
        >
          {i18n(I18nKey.aiToolsVisit)}
          <ExternalLink size={13} />
        </a>
      )}
    </article>
  );
}

export function ToolCard({ tool, index }: { tool: Tool; index: number }) {
  const color = tool.color || "var(--primary)";
  const external = !tool.url.startsWith("/");
  return (
    <a
      href={tool.url}
      target={external ? "_blank" : undefined}
      rel={external ? "noopener noreferrer" : undefined}
      className="feature-card tool-card group block p-5"
      style={{ animationDelay: `${index * 100}ms` }}
    >
      <div className="mb-3 flex items-start gap-4">
        <span
          className="feature-icon"
          style={{ color, backgroundColor: `color-mix(in srgb, ${color} 12%, transparent)` }}
        >
          <Icon icon={tool.icon} />
        </span>
        <div className="min-w-0 flex-1">
          <div className="flex items-center justify-between gap-2">
            <h2>{tool.name}</h2>
            {external ? (
              <ExternalLink size={17} className="shrink-0 text-[var(--primary)]" />
            ) : (
              <ArrowRight size={17} className="shrink-0 text-[var(--primary)]" />
            )}
          </div>
        </div>
      </div>
      <p className="feature-description line-clamp-2 min-h-10">{tool.description}</p>
      {tool.tags?.length ? (
        <div className="mt-3 flex flex-wrap gap-1.5">
          {tool.tags.map((tag) => (
            <span className="feature-chip muted" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      <div className="mt-3 inline-flex items-center gap-1 text-xs font-medium text-[var(--primary)] opacity-0 transition-opacity group-hover:opacity-100">
        {i18n(I18nKey.toolsOpen)}
        <ArrowRight size={14} />
      </div>
    </a>
  );
}

const animeStatus: Record<AnimeItem["status"], { label: string; className: string; icon: string }> =
  {
    watching: { label: i18n(I18nKey.animeStatusWatching), className: "watching", icon: "▶" },
    completed: { label: i18n(I18nKey.animeStatusCompleted), className: "completed", icon: "✓" },
    planned: { label: i18n(I18nKey.animeStatusPlanned), className: "planned", icon: "♥" },
    onhold: { label: i18n(I18nKey.animeStatusOnHold), className: "onhold", icon: "Ⅱ" },
    dropped: { label: i18n(I18nKey.animeStatusDropped), className: "dropped", icon: "×" },
  };
export function AnimeCard({ anime }: { anime: AnimeItem }) {
  const status = animeStatus[anime.status];
  const progress =
    anime.totalEpisodes > 0 ? Math.min(100, (anime.progress / anime.totalEpisodes) * 100) : 0;
  return (
    <article className="anime-item group">
      <div className="relative aspect-[2/3] overflow-hidden">
        <a href={anime.link} target="_blank" rel="noopener noreferrer" className="block h-full">
          <SiteImage
            fill
            src={anime.cover}
            alt={anime.title}
            sizes="(min-width: 768px) 18rem, 50vw"
            className="object-cover transition-transform duration-300 group-hover:scale-110"
          />
        </a>
        <span className={`anime-status ${status.className}`}>
          {status.icon} {status.label}
        </span>
        <span className="anime-rating">
          <Star size={12} fill="currentColor" />
          {anime.rating}
        </span>
        {anime.status === "watching" && (
          <div className="anime-progress">
            <div>
              <span style={{ width: `${progress}%` }} />
            </div>
            <small>
              {anime.progress}/{anime.totalEpisodes} ({Math.round(progress)}%)
            </small>
          </div>
        )}
      </div>
      <div className="p-3">
        <h2 className="mb-1 text-sm">{anime.title}</h2>
        <p className="feature-description mb-2 line-clamp-2 text-xs">{anime.description}</p>
        <dl className="anime-details">
          <div>
            <dt>{i18n(I18nKey.animeYear)}</dt>
            <dd>{anime.year}</dd>
          </div>
          <div>
            <dt>{i18n(I18nKey.animeStudio)}</dt>
            <dd>{anime.studio}</dd>
          </div>
        </dl>
        <div className="mt-2 flex flex-wrap gap-1">
          {anime.genre.map((genre) => (
            <span className="feature-chip muted" key={genre}>
              {genre}
            </span>
          ))}
        </div>
      </div>
    </article>
  );
}

export function DiaryCard({ moment, index }: { moment: DiaryItem; index: number }) {
  const diff = Math.max(0, Date.now() - new Date(moment.date).getTime());
  const minutes = Math.floor(diff / 60_000);
  const relative =
    minutes < 60
      ? `${minutes}${i18n(I18nKey.diaryMinutesAgo)}`
      : minutes < 1440
        ? `${Math.floor(minutes / 60)}${i18n(I18nKey.diaryHoursAgo)}`
        : `${Math.floor(minutes / 1440)}${i18n(I18nKey.diaryDaysAgo)}`;
  const imageClass =
    moment.images?.length === 1
      ? "single"
      : moment.images?.length === 2
        ? "double"
        : moment.images?.length === 3
          ? "triple"
          : "many";
  return (
    <article className="feature-card diary-card p-5">
      <p className="text-90 mb-3 text-sm leading-relaxed md:text-base">{moment.content}</p>
      {moment.images?.length ? (
        <div className={`diary-images ${imageClass}`}>
          {moment.images.map((image) => (
            <a
              href={image}
              data-fancybox={`diary-${index}`}
              key={image}
              className="relative aspect-square overflow-hidden rounded-lg"
            >
              <SiteImage
                fill
                src={image}
                alt="Diary moment"
                sizes="(min-width: 768px) 20rem, 50vw"
                className="object-cover transition-transform duration-300 hover:scale-105"
              />
            </a>
          ))}
        </div>
      ) : null}
      {moment.tags?.length ? (
        <div className="mb-3 flex flex-wrap gap-1.5">
          {moment.tags.map((tag) => (
            <span className="btn-regular rounded-lg px-2 py-1 text-xs" key={tag}>
              {tag}
            </span>
          ))}
        </div>
      ) : null}
      <div className="feature-meta border-t border-[var(--line-divider)] pt-3">
        <time dateTime={moment.date}>
          <Clock3 size={14} />
          {relative}
        </time>
        {moment.location && (
          <span>
            <MapPin size={14} />
            {moment.location}
          </span>
        )}
        {moment.mood && <span>{moment.mood}</span>}
      </div>
    </article>
  );
}

export function AlbumCard({ album }: { album: AlbumGroup }) {
  return (
    <Link href={`/albums/${album.id}/`} className="album-card group">
      <div className="relative aspect-[4/3] min-h-48 overflow-hidden">
        <SiteImage
          fill
          src={album.cover}
          alt={album.title}
          sizes="(min-width: 768px) 50vw, 100vw"
          className="object-cover transition-transform duration-500 group-hover:scale-105"
        />
        <div className="album-overlay" />
        <div className="absolute top-2 right-2 flex gap-1.5">
          {album.protected && (
            <span className="album-count">
              <LockKeyhole size={12} />
            </span>
          )}
          <span className="album-count">
            {album.photoCount} {i18n(I18nKey.albumsPhotosCount)}
          </span>
        </div>
        <div className="absolute inset-x-0 bottom-0 p-4 text-white">
          <h2>{album.title}</h2>
          {album.description && (
            <p className="mt-1 line-clamp-1 text-xs text-white/75">{album.description}</p>
          )}
          <div className="mt-1.5 flex flex-wrap gap-3 text-xs text-white/70">
            <span>
              {new Date(album.date).toLocaleDateString(siteConfig.lang, { timeZone: "UTC" })}
            </span>
            {album.location && (
              <span className="inline-flex items-center gap-0.5">
                <MapPin size={12} />
                {album.location}
              </span>
            )}
          </div>
          {album.tags?.length ? (
            <div className="mt-2 flex flex-wrap gap-1">
              {album.tags.slice(0, 4).map((tag) => (
                <span className="rounded bg-white/20 px-1.5 py-0.5 text-[0.6rem]" key={tag}>
                  {tag}
                </span>
              ))}
            </div>
          ) : null}
        </div>
      </div>
    </Link>
  );
}

export function AlbumHero({ album }: { album: AlbumGroup }) {
  return (
    <section className="album-hero relative overflow-hidden rounded-[var(--radius-large)]">
      <SiteImage fill src={album.cover} alt={album.title} sizes="100vw" className="object-cover" />
      <div className="album-overlay" />
      <Link
        href="/albums/"
        className="absolute top-4 left-4 inline-flex items-center gap-1.5 rounded-lg bg-black/35 px-3 py-1.5 text-sm text-white backdrop-blur-sm hover:bg-black/50"
      >
        <ArrowLeft size={16} />
        {i18n(I18nKey.albumsBackToList)}
      </Link>
      <div className="absolute inset-x-0 bottom-0 p-6 text-white">
        <h1 className="mb-2 text-2xl font-bold sm:text-3xl">{album.title}</h1>
        {album.description && (
          <p className="mb-2 line-clamp-2 max-w-2xl text-sm text-white/75">{album.description}</p>
        )}
        <div className="flex flex-wrap items-center gap-4 text-sm text-white/80">
          <span>
            <CalendarDays size={14} />
            {new Date(album.date).toLocaleDateString(siteConfig.lang, { timeZone: "UTC" })}
          </span>
          {album.location && (
            <span>
              <MapPin size={14} />
              {album.location}
            </span>
          )}
          <span>
            {album.photoCount} {i18n(I18nKey.albumsPhotosCount)}
          </span>
        </div>
      </div>
    </section>
  );
}
