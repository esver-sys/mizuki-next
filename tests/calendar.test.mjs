import assert from "node:assert/strict";
import test from "node:test";
import {
  getBuiltInHolidays,
  getDayEvents,
  getLunarInfo,
  getUpcomingEvents,
} from "../src/data/calendar.ts";

test("calendar computes Chinese lunar dates and major festivals accurately", () => {
  const springFestival = getLunarInfo(2026, 1, 17); // 2026-02-17 正月初一
  assert.equal(springFestival.month, 1);
  assert.equal(springFestival.day, 1);
  assert.equal(springFestival.fullLabel, "农历正月初一");

  assert.ok(
    getBuiltInHolidays(2026, 1, 17).some((item) => item.title === "春节"),
    "2026-02-17 includes 春节"
  );
  assert.ok(
    getBuiltInHolidays(2026, 1, 16).some((item) => item.title === "除夕"),
    "2026-02-16 includes 除夕"
  );
  assert.ok(
    getBuiltInHolidays(2026, 8, 25).some((item) => item.title === "中秋节"),
    "2026-09-25 includes 中秋节"
  );
  assert.ok(
    getBuiltInHolidays(2026, 11, 25).some((item) => item.title === "圣诞节"),
    "2026-12-25 includes 圣诞节"
  );
});

test("calendar matches solar/lunar birthdays, memos, and upcoming countdowns", () => {
  const custom = [
    {
      id: "bday-lunar",
      title: "农历生日示例",
      type: "birthday",
      lunarMonthDay: { month: 8, day: 15 },
    },
    {
      id: "memo-once",
      title: "项目发布复盘",
      type: "memo",
      date: "2026-11-30",
    },
  ];

  const midAutumnEvents = getDayEvents(2026, 8, 25, custom);
  assert.ok(midAutumnEvents.some((item) => item.id === "bday-lunar" && item.type === "birthday"));
  assert.ok(midAutumnEvents.some((item) => item.title === "中秋节"));

  const nov30Events = getDayEvents(2026, 10, 30, custom);
  assert.ok(nov30Events.some((item) => item.id === "memo-once" && item.type === "memo"));

  const upcoming = getUpcomingEvents(2026, 10, 30, {
    horizonDays: 40,
    limit: 3,
    customEvents: custom,
  });
  assert.equal(upcoming.length, 3);
  assert.equal(upcoming[0].daysUntil, 0);
  assert.equal(upcoming[0].event.id, "memo-once");
  assert.ok(upcoming.some((item) => item.event.title === "冬至" || item.event.title === "平安夜"));
});
