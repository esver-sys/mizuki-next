import { siteConfig } from "@/config/siteConfig";

export type CalendarEventType = "holiday" | "birthday" | "anniversary" | "memo";

export interface CalendarEventConfig {
  id: string;
  title: string;
  type: CalendarEventType;
  /** 指定某一天，格式 YYYY-MM-DD */
  date?: string;
  /** 每年固定公历日期，格式 MM-DD */
  monthDay?: string;
  /** 每年固定农历日期（忽略闰月） */
  lunarMonthDay?: { month: number; day: number };
  /** 备注说明 */
  note?: string;
}

export interface CalendarEventItem {
  id: string;
  title: string;
  type: CalendarEventType;
  note?: string;
  /** 是否为用户在浏览器本地添加的备忘 */
  local?: boolean;
  /** 是否每年重复 */
  recurring?: boolean;
}

export interface CalendarPostItem {
  title: string;
  date: string; // YYYY-MM-DD
  url: string;
}

export interface LunarDateInfo {
  month: number;
  day: number;
  isLeap: boolean;
  monthLabel: string;
  dayLabel: string;
  /** 简短网格标签，如 初一显示月份，其余显示初二/十五等 */
  shortLabel: string;
  /** 完整农历显示，如 农历十月廿二 */
  fullLabel: string;
}

export interface UpcomingCalendarEvent {
  dateKey: string;
  year: number;
  month: number; // 0-indexed
  day: number;
  daysUntil: number;
  event: CalendarEventItem;
}

/**
 * 个人日历自定义事件配置（支持生日、纪念日、备忘与自定义节日）
 * - 公历每年重复：填写 monthDay: "MM-DD"
 * - 农历每年重复：填写 lunarMonthDay: { month: 8, day: 15 }
 * - 单次日程备忘：填写 date: "YYYY-MM-DD"
 */
const siteStartMonthDay = (siteConfig.siteStartDate || "2025-01-01").slice(5, 10);

export const calendarEventsData: CalendarEventConfig[] = [
  {
    id: "site-anniversary",
    title: `${siteConfig.title} 建站纪念日`,
    type: "anniversary",
    monthDay: siteStartMonthDay,
    note: `始于 ${siteConfig.siteStartDate || "2025-01-01"}`,
  },
  {
    id: "programmer-day",
    title: "程序员节",
    type: "holiday",
    monthDay: "10-24",
    note: "1024 · Keep shipping",
  },
  {
    id: "memo-monthly-review",
    title: "月末复盘与归档整理",
    type: "memo",
    monthDay: "11-30",
    note: "整理本月笔记、相册与待办事项",
  },
  {
    id: "memo-year-end",
    title: "年度总结与新年计划",
    type: "memo",
    monthDay: "12-31",
    note: "回顾这一年的收获与成长",
  },
];

const LUNAR_MONTH_INDEX: Record<string, number> = {
  正月: 1,
  一月: 1,
  二月: 2,
  三月: 3,
  四月: 4,
  五月: 5,
  六月: 6,
  七月: 7,
  八月: 8,
  九月: 9,
  十月: 10,
  冬月: 11,
  十一月: 11,
  腊月: 12,
  十二月: 12,
};

const LUNAR_MONTH_NAMES = [
  "",
  "正月",
  "二月",
  "三月",
  "四月",
  "五月",
  "六月",
  "七月",
  "八月",
  "九月",
  "十月",
  "冬月",
  "腊月",
];

const CN_DIGITS = ["", "一", "二", "三", "四", "五", "六", "七", "八", "九", "十"];

function formatLunarDay(day: number): string {
  if (day <= 10) return day === 10 ? "初十" : `初${CN_DIGITS[day]}`;
  if (day < 20) return `十${CN_DIGITS[day - 10]}`;
  if (day === 20) return "二十";
  if (day < 30) return `廿${CN_DIGITS[day - 20]}`;
  return "三十";
}

let chineseCalendarFormatter: Intl.DateTimeFormat | null = null;
function getChineseFormatter(): Intl.DateTimeFormat | null {
  if (chineseCalendarFormatter) return chineseCalendarFormatter;
  try {
    chineseCalendarFormatter = new Intl.DateTimeFormat("zh-CN-u-ca-chinese", {
      month: "long",
      day: "numeric",
      timeZone: "UTC",
    });
    return chineseCalendarFormatter;
  } catch {
    return null;
  }
}

const lunarCache = new Map<string, LunarDateInfo>();

export function formatDateKey(year: number, month: number, day: number): string {
  return `${year}-${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;
}

export function getLunarInfo(year: number, month: number, day: number): LunarDateInfo {
  const key = formatDateKey(year, month, day);
  const cached = lunarCache.get(key);
  if (cached) return cached;

  const fallback: LunarDateInfo = {
    month: 0,
    day: 0,
    isLeap: false,
    monthLabel: "",
    dayLabel: "",
    shortLabel: "",
    fullLabel: "",
  };

  const formatter = getChineseFormatter();
  if (!formatter) return fallback;

  const parts = formatter.formatToParts(new Date(Date.UTC(year, month, day, 12)));
  const rawMonth = parts.find((part) => part.type === "month")?.value || "";
  const rawDay = parts.find((part) => part.type === "day")?.value || "";
  const isLeap = rawMonth.startsWith("闰");
  const cleanMonth = rawMonth.replace(/^闰/, "");
  const lunarMonth =
    LUNAR_MONTH_INDEX[cleanMonth] ?? Number.parseInt(cleanMonth.replace(/\D/g, ""), 10);
  const lunarDay = Number.parseInt(rawDay.replace(/\D/g, ""), 10);

  if (
    !Number.isFinite(lunarMonth) ||
    !Number.isFinite(lunarDay) ||
    lunarMonth < 1 ||
    lunarDay < 1
  ) {
    return fallback;
  }

  const baseMonthName = LUNAR_MONTH_NAMES[lunarMonth] || cleanMonth;
  const monthLabel = `${isLeap ? "闰" : ""}${baseMonthName}`;
  const dayLabel = formatLunarDay(lunarDay);
  const result: LunarDateInfo = {
    month: lunarMonth,
    day: lunarDay,
    isLeap,
    monthLabel,
    dayLabel,
    shortLabel: lunarDay === 1 ? monthLabel : dayLabel,
    fullLabel: `农历${monthLabel}${dayLabel}`,
  };
  lunarCache.set(key, result);
  return result;
}

const SOLAR_HOLIDAYS: Record<string, string> = {
  "01-01": "元旦",
  "02-14": "情人节",
  "03-08": "妇女节",
  "03-12": "植树节",
  "04-01": "愚人节",
  "05-01": "劳动节",
  "05-04": "青年节",
  "06-01": "儿童节",
  "07-01": "建党节",
  "08-01": "建军节",
  "09-10": "教师节",
  "10-01": "国庆节",
  "10-31": "万圣夜",
  "11-11": "双十一",
  "12-24": "平安夜",
  "12-25": "圣诞节",
};

const LUNAR_HOLIDAYS: Record<string, string> = {
  "1-1": "春节",
  "1-15": "元宵节",
  "2-2": "龙抬头",
  "5-5": "端午节",
  "7-7": "七夕节",
  "7-15": "中元节",
  "8-15": "中秋节",
  "9-9": "重阳节",
  "12-8": "腊八节",
  "12-23": "小年",
};

/** 寿星公式近似计算 2000-2099 年清明与冬至日期 */
function getQingmingDay(year: number): number {
  const y = year % 100;
  return Math.floor(y * 0.2422 + 4.81) - Math.floor(y / 4);
}

function getWinterSolsticeDay(year: number): number {
  const y = year % 100;
  return Math.floor(y * 0.2422 + 21.94) - Math.floor(y / 4);
}

function getNthWeekdayOfMonth(year: number, month: number, weekday: number, nth: number): number {
  const firstWeekday = new Date(Date.UTC(year, month, 1)).getUTCDay();
  const offset = (weekday - firstWeekday + 7) % 7;
  return 1 + offset + (nth - 1) * 7;
}

export function getBuiltInHolidays(year: number, month: number, day: number): CalendarEventItem[] {
  const results: CalendarEventItem[] = [];
  const monthDay = `${String(month + 1).padStart(2, "0")}-${String(day).padStart(2, "0")}`;

  if (SOLAR_HOLIDAYS[monthDay]) {
    results.push({
      id: `solar-${monthDay}`,
      title: SOLAR_HOLIDAYS[monthDay],
      type: "holiday",
      recurring: true,
    });
  }

  // 清明节（4月）与冬至（12月）
  if (month === 3 && day === getQingmingDay(year)) {
    results.push({
      id: `term-qingming-${year}`,
      title: "清明节",
      type: "holiday",
      recurring: true,
    });
  }
  if (month === 11 && day === getWinterSolsticeDay(year)) {
    results.push({ id: `term-dongzhi-${year}`, title: "冬至", type: "holiday", recurring: true });
  }

  // 母亲节（5月第2个周日）、父亲节（6月第3个周日）、感恩节（11月第4个周四）
  if (month === 4 && day === getNthWeekdayOfMonth(year, 4, 0, 2)) {
    results.push({
      id: `float-mothers-${year}`,
      title: "母亲节",
      type: "holiday",
      recurring: true,
    });
  }
  if (month === 5 && day === getNthWeekdayOfMonth(year, 5, 0, 3)) {
    results.push({
      id: `float-fathers-${year}`,
      title: "父亲节",
      type: "holiday",
      recurring: true,
    });
  }
  if (month === 10 && day === getNthWeekdayOfMonth(year, 10, 4, 4)) {
    results.push({
      id: `float-thanksgiving-${year}`,
      title: "感恩节",
      type: "holiday",
      recurring: true,
    });
  }

  // 农历传统节日与除夕
  const lunar = getLunarInfo(year, month, day);
  if (!lunar.isLeap && lunar.month > 0) {
    const lunarKey = `${lunar.month}-${lunar.day}`;
    if (LUNAR_HOLIDAYS[lunarKey]) {
      results.push({
        id: `lunar-${lunarKey}`,
        title: LUNAR_HOLIDAYS[lunarKey],
        type: "holiday",
        note: lunar.fullLabel,
        recurring: true,
      });
    }
    const nextDate = new Date(Date.UTC(year, month, day + 1));
    const nextLunar = getLunarInfo(
      nextDate.getUTCFullYear(),
      nextDate.getUTCMonth(),
      nextDate.getUTCDate()
    );
    if (!nextLunar.isLeap && nextLunar.month === 1 && nextLunar.day === 1) {
      results.push({
        id: `lunar-chuxi-${year}`,
        title: "除夕",
        type: "holiday",
        note: lunar.fullLabel,
        recurring: true,
      });
    }
  }

  return results;
}

export function getDayEvents(
  year: number,
  month: number,
  day: number,
  customEvents: CalendarEventConfig[] = calendarEventsData,
  localEvents: CalendarEventConfig[] = []
): CalendarEventItem[] {
  const dateKey = formatDateKey(year, month, day);
  const monthDay = dateKey.slice(5, 10);
  const lunar = getLunarInfo(year, month, day);

  const matched: CalendarEventItem[] = [];

  const matchConfig = (list: CalendarEventConfig[], isLocal: boolean) => {
    for (const item of list) {
      const matchDate = item.date === dateKey;
      const matchSolarAnnual = item.monthDay === monthDay;
      const matchLunarAnnual =
        Boolean(item.lunarMonthDay) &&
        !lunar.isLeap &&
        item.lunarMonthDay?.month === lunar.month &&
        item.lunarMonthDay?.day === lunar.day;

      if (matchDate || matchSolarAnnual || matchLunarAnnual) {
        matched.push({
          id: item.id,
          title: item.title,
          type: item.type,
          note: item.note,
          local: isLocal,
          recurring: Boolean(item.monthDay || item.lunarMonthDay),
        });
      }
    }
  };

  // 优先级：个人生日/纪念日/备忘（含本地备忘）在前，内置节日在后
  matchConfig(localEvents, true);
  matchConfig(customEvents, false);
  matched.push(...getBuiltInHolidays(year, month, day));

  return matched;
}

export function getUpcomingEvents(
  fromYear: number,
  fromMonth: number,
  fromDay: number,
  options: {
    horizonDays?: number;
    limit?: number;
    customEvents?: CalendarEventConfig[];
    localEvents?: CalendarEventConfig[];
  } = {}
): UpcomingCalendarEvent[] {
  const horizonDays = options.horizonDays ?? 60;
  const limit = options.limit ?? 3;
  const customEvents = options.customEvents ?? calendarEventsData;
  const localEvents = options.localEvents ?? [];
  const upcoming: UpcomingCalendarEvent[] = [];

  for (let offset = 0; offset <= horizonDays && upcoming.length < limit; offset++) {
    const cursor = new Date(Date.UTC(fromYear, fromMonth, fromDay + offset));
    const y = cursor.getUTCFullYear();
    const m = cursor.getUTCMonth();
    const d = cursor.getUTCDate();
    const events = getDayEvents(y, m, d, customEvents, localEvents);
    for (const event of events) {
      if (upcoming.length >= limit) break;
      upcoming.push({
        dateKey: formatDateKey(y, m, d),
        year: y,
        month: m,
        day: d,
        daysUntil: offset,
        event,
      });
    }
  }

  return upcoming;
}
