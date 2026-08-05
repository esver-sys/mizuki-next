"use client";

import { HeartPulse, Text, Timer } from "lucide-react";
import { useEffect, useState } from "react";
import I18nKey from "@/i18n/i18nKey";
import { i18n } from "@/i18n/translation";
import { Icon } from "@/components/ui/Icon";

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

export function CalendarWidget() {
  const now = useCurrentTime();
  const today = new Date(now);
  const year = today.getFullYear();
  const month = today.getMonth();
  const start = (new Date(year, month, 1).getDay() + 6) % 7;
  const count = new Date(year, month + 1, 0).getDate();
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
  return (
    <Widget>
      <div className="mb-3 flex items-center justify-between font-bold">
        <span>{i18n(months[month])}</span>
        <span>{year}</span>
      </div>
      <div className="grid grid-cols-7 gap-1 text-center text-xs">
        {weekDays.map((key) => (
          <span key={key} className="text-50 py-1">
            {i18n(key)}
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
