"use client";

import Link from "next/link";
import {
  BookOpen,
  Cake,
  CalendarDays,
  ChevronLeft,
  ChevronRight,
  HeartPulse,
  Plus,
  Sparkles,
  StickyNote,
  Text,
  Timer,
  Trash2,
  X,
} from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { Icon } from "@/components/ui/Icon";
import {
  calendarEventsData,
  formatDateKey,
  getDayEvents,
  getLunarInfo,
  getUpcomingEvents,
  type CalendarEventConfig,
  type CalendarEventType,
  type CalendarPostItem,
} from "@/data/calendar";

const LOCAL_MEMOS_STORAGE_KEY = "mizuki-calendar-memos-v1";

function useCurrentTime() {
  const [now, setNow] = useState(() => Date.now());
  useEffect(() => {
    const update = () => setNow(Date.now());
    const interval = window.setInterval(update, 60_000);
    return () => window.clearInterval(interval);
  }, []);
  return now;
}

function Widget({
  children,
  title,
  icon,
}: {
  children: React.ReactNode;
  title?: string;
  icon?: string;
}) {
  return (
    <section className="card-base onload-animation p-4">
      {title && (
        <header className="mb-3 flex items-center gap-2 font-bold">
          {icon && <Icon icon={icon} className="text-xl text-[var(--primary)]" />}
          <span>{title}</span>
        </header>
      )}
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

export function SiteStats({
  postCount,
  categoryCount,
  tagCount,
  totalWords,
  siteStart,
  latestPublished,
}: {
  postCount: number;
  categoryCount: number;
  tagCount: number;
  totalWords: number;
  siteStart: string;
  latestPublished: number;
}) {
  const now = useCurrentTime();
  const days = Math.max(0, Math.ceil((now - new Date(siteStart).getTime()) / 86_400_000));
  const last = Math.max(0, Math.floor((now - latestPublished) / 86_400_000));
  return (
    <Widget title={i18n(I18nKey.siteStats)} icon="material-symbols:monitoring">
      <div className="flex flex-col gap-1">
        <Stat icon={<Text size={18} />} name={i18n(I18nKey.siteStatsPostCount)} value={postCount} />
        <Stat
          icon={<Icon icon="material-symbols:folder-outline" className="text-lg" />}
          name={i18n(I18nKey.siteStatsCategoryCount)}
          value={categoryCount}
        />
        <Stat
          icon={<Icon icon="material-symbols:label-outline" className="text-lg" />}
          name={i18n(I18nKey.siteStatsTagCount)}
          value={tagCount}
        />
        <Stat
          icon={<Text size={18} />}
          name={i18n(I18nKey.siteStatsTotalWords)}
          value={totalWords.toLocaleString()}
        />
        <Stat
          icon={<Timer size={18} />}
          name={i18n(I18nKey.siteStatsRunningDays)}
          value={i18n(I18nKey.siteStatsDays).replace("{days}", String(days))}
        />
        <Stat
          icon={<HeartPulse size={18} />}
          name={i18n(I18nKey.siteStatsLastUpdate)}
          value={i18n(I18nKey.siteStatsDaysAgo).replace("{days}", String(last))}
        />
      </div>
    </Widget>
  );
}

const EVENT_META: Record<
  CalendarEventType,
  { label: string; dotClass: string; badgeClass: string }
> = {
  birthday: {
    label: "生日",
    dotClass: "bg-rose-500",
    badgeClass: "bg-rose-500/12 text-rose-600 dark:text-rose-300",
  },
  anniversary: {
    label: "纪念日",
    dotClass: "bg-amber-500",
    badgeClass: "bg-amber-500/12 text-amber-700 dark:text-amber-300",
  },
  holiday: {
    label: "节日",
    dotClass: "bg-emerald-500",
    badgeClass: "bg-emerald-500/12 text-emerald-700 dark:text-emerald-300",
  },
  memo: {
    label: "备忘",
    dotClass: "bg-sky-500",
    badgeClass: "bg-sky-500/12 text-sky-700 dark:text-sky-300",
  },
};

const WEEKDAY_CN = ["周日", "周一", "周二", "周三", "周四", "周五", "周六"];

function EventIcon({ type }: { type: CalendarEventType }) {
  if (type === "birthday") return <Cake size={12} className="shrink-0" />;
  if (type === "anniversary") return <Sparkles size={12} className="shrink-0" />;
  if (type === "holiday") return <CalendarDays size={12} className="shrink-0" />;
  return <StickyNote size={12} className="shrink-0" />;
}

function readLocalMemos(): CalendarEventConfig[] {
  try {
    const raw = window.localStorage.getItem(LOCAL_MEMOS_STORAGE_KEY);
    if (!raw) return [];
    const parsed = JSON.parse(raw) as unknown;
    if (!Array.isArray(parsed)) return [];
    return parsed.filter(
      (item): item is CalendarEventConfig =>
        Boolean(item) &&
        typeof item === "object" &&
        typeof (item as CalendarEventConfig).id === "string" &&
        typeof (item as CalendarEventConfig).title === "string" &&
        ["holiday", "birthday", "anniversary", "memo"].includes((item as CalendarEventConfig).type)
    );
  } catch {
    return [];
  }
}

export function CalendarWidget({ posts = [] }: { posts?: CalendarPostItem[] }) {
  const now = useCurrentTime();
  const today = new Date(now);
  const todayYear = today.getFullYear();
  const todayMonth = today.getMonth();
  const todayDay = today.getDate();
  const todayKey = formatDateKey(todayYear, todayMonth, todayDay);

  const [viewYear, setViewYear] = useState(todayYear);
  const [viewMonth, setViewMonth] = useState(todayMonth);
  const [selectedDate, setSelectedDate] = useState({
    year: todayYear,
    month: todayMonth,
    day: todayDay,
  });
  const [localMemos, setLocalMemos] = useState<CalendarEventConfig[]>([]);
  const [addingMemo, setAddingMemo] = useState(false);
  const [memoTitle, setMemoTitle] = useState("");
  const [memoType, setMemoType] = useState<CalendarEventType>("memo");
  const [memoAnnual, setMemoAnnual] = useState(false);

  useEffect(() => {
    setLocalMemos(readLocalMemos());
  }, []);

  const persistLocalMemos = (next: CalendarEventConfig[]) => {
    setLocalMemos(next);
    try {
      window.localStorage.setItem(LOCAL_MEMOS_STORAGE_KEY, JSON.stringify(next));
    } catch {
      // 忽略隐私模式下 localStorage 不可用
    }
  };

  const postsByDate = useMemo(() => {
    const map = new Map<string, CalendarPostItem[]>();
    for (const post of posts) {
      const list = map.get(post.date) ?? [];
      list.push(post);
      map.set(post.date, list);
    }
    return map;
  }, [posts]);

  const months = [
    I18nKey.calendarJanuary,
    I18nKey.calendarFebruary,
    I18nKey.calendarMarch,
    I18nKey.calendarApril,
    I18nKey.calendarMay,
    I18nKey.calendarJune,
    I18nKey.calendarJuly,
    I18nKey.calendarAugust,
    I18nKey.calendarSeptember,
    I18nKey.calendarOctober,
    I18nKey.calendarNovember,
    I18nKey.calendarDecember,
  ];
  const weekDays = [
    I18nKey.calendarMonday,
    I18nKey.calendarTuesday,
    I18nKey.calendarWednesday,
    I18nKey.calendarThursday,
    I18nKey.calendarFriday,
    I18nKey.calendarSaturday,
    I18nKey.calendarSunday,
  ];

  const startOffset = (new Date(viewYear, viewMonth, 1).getDay() + 6) % 7;
  const daysInMonth = new Date(viewYear, viewMonth + 1, 0).getDate();
  const selectedKey = formatDateKey(selectedDate.year, selectedDate.month, selectedDate.day);
  const isViewingTodayMonth = viewYear === todayYear && viewMonth === todayMonth;
  const showTodayButton = !isViewingTodayMonth || selectedKey !== todayKey;

  const selectedLunar = getLunarInfo(selectedDate.year, selectedDate.month, selectedDate.day);
  const selectedWeekday =
    WEEKDAY_CN[new Date(selectedDate.year, selectedDate.month, selectedDate.day).getDay()];
  const selectedEvents = getDayEvents(
    selectedDate.year,
    selectedDate.month,
    selectedDate.day,
    calendarEventsData,
    localMemos
  );
  const selectedPosts = postsByDate.get(selectedKey) ?? [];

  const upcomingEvents = useMemo(
    () =>
      getUpcomingEvents(todayYear, todayMonth, todayDay, {
        horizonDays: 90,
        limit: 3,
        customEvents: calendarEventsData,
        localEvents: localMemos,
      }),
    [todayYear, todayMonth, todayDay, localMemos]
  );

  const shiftMonth = (delta: number) => {
    const next = new Date(viewYear, viewMonth + delta, 1);
    setViewYear(next.getFullYear());
    setViewMonth(next.getMonth());
  };

  const jumpToDate = (year: number, month: number, day: number) => {
    setViewYear(year);
    setViewMonth(month);
    setSelectedDate({ year, month, day });
    setAddingMemo(false);
  };

  const handleSaveMemo = (event: React.FormEvent) => {
    event.preventDefault();
    const title = memoTitle.trim();
    if (!title) return;
    const isRecurring = memoAnnual || memoType === "birthday" || memoType === "anniversary";
    const entry: CalendarEventConfig = {
      id: `local-${Date.now()}-${Math.random().toString(36).slice(2, 6)}`,
      title,
      type: memoType,
      ...(isRecurring ? { monthDay: selectedKey.slice(5, 10) } : { date: selectedKey }),
    };
    persistLocalMemos([entry, ...localMemos]);
    setMemoTitle("");
    setMemoAnnual(false);
    setAddingMemo(false);
  };

  const handleDeleteLocalMemo = (id: string) => {
    persistLocalMemos(localMemos.filter((item) => item.id !== id));
  };

  return (
    <Widget>
      {/* 头部：月份切换与回到今天 */}
      <div className="mb-2.5 flex items-center justify-between gap-2">
        <div className="flex items-baseline gap-1.5 font-bold">
          <span className="text-sm">{i18n(months[viewMonth])}</span>
          <span className="text-xs font-semibold text-[var(--content-meta)]">{viewYear}</span>
        </div>
        <div className="flex items-center gap-1">
          {showTodayButton && (
            <button
              type="button"
              onClick={() => jumpToDate(todayYear, todayMonth, todayDay)}
              className="rounded-md bg-[var(--primary)]/12 px-1.5 py-0.5 text-[11px] font-semibold text-[var(--primary)] transition-colors hover:bg-[var(--primary)]/20"
              aria-label="回到今天"
            >
              今
            </button>
          )}
          <button
            type="button"
            onClick={() => shiftMonth(-1)}
            className="btn-plain flex h-6 w-6 items-center justify-center rounded-md"
            aria-label="上个月"
          >
            <ChevronLeft size={14} />
          </button>
          <button
            type="button"
            onClick={() => shiftMonth(1)}
            className="btn-plain flex h-6 w-6 items-center justify-center rounded-md"
            aria-label="下个月"
          >
            <ChevronRight size={14} />
          </button>
        </div>
      </div>

      {/* 日期网格 */}
      <div className="grid grid-cols-7 gap-0.5 text-center text-xs">
        {weekDays.map((key) => (
          <span key={key} className="text-50 py-1 text-[11px] font-medium">
            {i18n(key)}
          </span>
        ))}
        {Array.from({ length: startOffset }).map((_, index) => (
          <span key={`e-${index}`} />
        ))}
        {Array.from({ length: daysInMonth }, (_, index) => index + 1).map((day) => {
          const dateKey = formatDateKey(viewYear, viewMonth, day);
          const isToday = dateKey === todayKey;
          const isSelected = dateKey === selectedKey;
          const dayEvents = getDayEvents(viewYear, viewMonth, day, calendarEventsData, localMemos);
          const dayPosts = postsByDate.get(dateKey) ?? [];
          const lunar = getLunarInfo(viewYear, viewMonth, day);

          // 收集当天高亮圆点（最多 3 个不同类别）
          const dotClasses: string[] = [];
          const seenTypes = new Set<string>();
          for (const ev of dayEvents) {
            if (!seenTypes.has(ev.type)) {
              seenTypes.add(ev.type);
              dotClasses.push(EVENT_META[ev.type].dotClass);
            }
          }
          if (dayPosts.length > 0) dotClasses.push("bg-[var(--primary)]");

          const tooltipParts = [
            `${viewMonth + 1}月${day}日 ${lunar.fullLabel}`.trim(),
            ...dayEvents.map((ev) => `${EVENT_META[ev.type].label}: ${ev.title}`),
            ...dayPosts.map((post) => `文章: ${post.title}`),
          ];

          return (
            <button
              key={day}
              type="button"
              onClick={() => {
                setSelectedDate({ year: viewYear, month: viewMonth, day });
                setAddingMemo(false);
              }}
              title={tooltipParts.join(" · ")}
              aria-label={tooltipParts.join("，")}
              aria-pressed={isSelected}
              className={`relative flex flex-col items-center justify-center rounded-lg py-1 transition-colors ${
                isToday
                  ? "bg-[var(--primary)] font-semibold text-white shadow-xs"
                  : isSelected
                    ? "bg-[var(--primary)]/14 font-semibold text-[var(--primary)] ring-1 ring-[var(--primary)]/45"
                    : "hover:bg-[var(--btn-plain-bg-hover)]"
              }`}
            >
              <span className="leading-tight">{day}</span>
              <span className="mt-0.5 flex h-1.5 items-center justify-center gap-0.5">
                {dotClasses.slice(0, 3).map((cls, idx) => (
                  <span
                    key={`${dateKey}-dot-${idx}`}
                    className={`h-1 w-1 rounded-full ${isToday ? "bg-white/90" : cls}`}
                  />
                ))}
              </span>
            </button>
          );
        })}
      </div>

      {/* 选中日期详情区 */}
      <div className="mt-3 border-t border-[var(--line-divider)] pt-2.5">
        <div className="mb-2 flex items-center justify-between gap-2">
          <div className="min-w-0">
            <div className="truncate text-xs font-bold">
              {selectedDate.month + 1}月{selectedDate.day}日 · {selectedWeekday}
            </div>
            {selectedLunar.fullLabel && (
              <div className="truncate text-[11px] text-[var(--content-meta)]">
                {selectedLunar.fullLabel}
              </div>
            )}
          </div>
          <button
            type="button"
            onClick={() => setAddingMemo((open) => !open)}
            className="inline-flex shrink-0 items-center gap-1 rounded-md bg-[var(--btn-regular-bg)] px-2 py-1 text-[11px] font-medium text-[var(--btn-content)] transition-colors hover:text-[var(--primary)]"
          >
            {addingMemo ? <X size={12} /> : <Plus size={12} />}
            <span>{addingMemo ? "取消" : "备忘"}</span>
          </button>
        </div>

        {/* 快速新增本地备忘 / 生日 */}
        {addingMemo && (
          <form
            onSubmit={handleSaveMemo}
            className="mb-2.5 space-y-2 rounded-lg border border-[var(--line-divider)] bg-[var(--btn-regular-bg)]/55 p-2"
          >
            <div className="flex items-center gap-1">
              {(["memo", "birthday", "anniversary"] as const).map((type) => (
                <button
                  key={type}
                  type="button"
                  onClick={() => {
                    setMemoType(type);
                    if (type === "birthday" || type === "anniversary") setMemoAnnual(true);
                  }}
                  className={`rounded-md px-2 py-0.5 text-[11px] font-medium transition-colors ${
                    memoType === type
                      ? "bg-[var(--primary)] text-white"
                      : "bg-[var(--card-bg)] text-[var(--content-meta)] hover:text-[var(--primary)]"
                  }`}
                >
                  {EVENT_META[type].label}
                </button>
              ))}
            </div>
            <div className="flex items-center gap-1.5">
              <input
                type="text"
                value={memoTitle}
                onChange={(e) => setMemoTitle(e.target.value)}
                placeholder={`记录 ${selectedDate.month + 1}/${selectedDate.day} 的${EVENT_META[memoType].label}...`}
                maxLength={40}
                className="min-w-0 flex-1 rounded-md border border-[var(--line-divider)] bg-[var(--card-bg)] px-2 py-1 text-xs outline-none focus:border-[var(--primary)]"
              />
              <button
                type="submit"
                disabled={!memoTitle.trim()}
                className="shrink-0 rounded-md bg-[var(--primary)] px-2.5 py-1 text-xs font-medium text-white disabled:opacity-45"
              >
                保存
              </button>
            </div>
            {memoType === "memo" && (
              <label className="flex cursor-pointer items-center gap-1.5 text-[11px] text-[var(--content-meta)]">
                <input
                  type="checkbox"
                  checked={memoAnnual}
                  onChange={(e) => setMemoAnnual(e.target.checked)}
                  className="accent-[var(--primary)]"
                />
                <span>每年这一天重复提醒</span>
              </label>
            )}
          </form>
        )}

        {/* 当日日程 + 文章 */}
        {selectedEvents.length > 0 || selectedPosts.length > 0 ? (
          <ul className="max-h-48 space-y-1.5 overflow-y-auto pr-0.5">
            {selectedEvents.map((ev) => (
              <li
                key={ev.id}
                className="flex items-start justify-between gap-2 rounded-lg bg-[var(--btn-regular-bg)]/50 px-2.5 py-1.5 text-xs"
              >
                <div className="min-w-0 flex-1">
                  <div className="flex items-center gap-1.5">
                    <span
                      className={`inline-flex shrink-0 items-center gap-1 rounded px-1.5 py-0.5 text-[10px] font-semibold ${EVENT_META[ev.type].badgeClass}`}
                    >
                      <EventIcon type={ev.type} />
                      {EVENT_META[ev.type].label}
                    </span>
                    <span className="truncate font-medium">{ev.title}</span>
                  </div>
                  {ev.note && (
                    <p className="mt-0.5 truncate text-[11px] text-[var(--content-meta)]">
                      {ev.note}
                    </p>
                  )}
                </div>
                {ev.local && (
                  <button
                    type="button"
                    onClick={() => handleDeleteLocalMemo(ev.id)}
                    className="mt-0.5 shrink-0 text-[var(--content-meta)] transition-colors hover:text-rose-500"
                    aria-label={`删除 ${ev.title}`}
                    title="删除本地备忘"
                  >
                    <Trash2 size={12} />
                  </button>
                )}
              </li>
            ))}
            {selectedPosts.map((post) => (
              <li key={post.url}>
                <Link
                  href={post.url}
                  className="flex items-center gap-1.5 rounded-lg bg-[var(--btn-regular-bg)]/50 px-2.5 py-1.5 text-xs transition-colors hover:bg-[var(--btn-regular-bg)] hover:text-[var(--primary)]"
                >
                  <span className="inline-flex shrink-0 items-center gap-1 rounded bg-[var(--primary)]/12 px-1.5 py-0.5 text-[10px] font-semibold text-[var(--primary)]">
                    <BookOpen size={11} />
                    文章
                  </span>
                  <span className="truncate font-medium">{post.title}</span>
                </Link>
              </li>
            ))}
          </ul>
        ) : (
          <p className="rounded-lg bg-[var(--btn-regular-bg)]/40 px-2.5 py-1.5 text-[11px] text-[var(--content-meta)]">
            这一天暂时没有日程，点右上角「+ 备忘」可随时记一笔。
          </p>
        )}

        {/* 近期日程倒计时 */}
        {upcomingEvents.length > 0 && (
          <div className="mt-2.5 border-t border-dashed border-[var(--line-divider)] pt-2">
            <div className="mb-1.5 flex items-center justify-between text-[11px] font-semibold text-[var(--content-meta)]">
              <span>近期日程</span>
              <span className="flex items-center gap-1.5 text-[10px] font-normal">
                <span className="inline-flex items-center gap-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-rose-500" />
                  生日
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-emerald-500" />
                  节日
                </span>
                <span className="inline-flex items-center gap-0.5">
                  <span className="h-1.5 w-1.5 rounded-full bg-sky-500" />
                  备忘
                </span>
              </span>
            </div>
            <div className="space-y-1">
              {upcomingEvents.map((item) => (
                <button
                  key={`${item.dateKey}-${item.event.id}`}
                  type="button"
                  onClick={() => jumpToDate(item.year, item.month, item.day)}
                  className="flex w-full items-center justify-between gap-2 rounded-md px-2 py-1 text-left text-[11px] transition-colors hover:bg-[var(--btn-plain-bg-hover)]"
                >
                  <span className="flex min-w-0 items-center gap-1.5">
                    <span
                      className={`h-1.5 w-1.5 shrink-0 rounded-full ${EVENT_META[item.event.type].dotClass}`}
                    />
                    <span className="truncate font-medium">{item.event.title}</span>
                  </span>
                  <span className="shrink-0 text-[10px] font-semibold text-[var(--primary)]">
                    {item.daysUntil === 0
                      ? "今天"
                      : item.daysUntil === 1
                        ? "明天"
                        : `${item.daysUntil} 天后`}
                  </span>
                </button>
              ))}
            </div>
          </div>
        )}
      </div>
    </Widget>
  );
}
