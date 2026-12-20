import { describe, expect, it } from "bun:test";
import { format } from "@/utils/tz-format";
import {
  dayKey,
  daysOfWeek,
  formatEventWhen,
  formatTimeRange,
  groupByDay,
  isMultiDay,
  movePeriod,
  parseDay,
  periodEnd,
  periodLabel,
  periodStart,
  shiftTimes,
  timeOnDay,
  toCalendarView,
  weeksOfMonth,
} from "./calendar";

const day = (iso: string) => format(new Date(iso), "yyyy-MM-dd");

const iso = (date: Date) => new Date(date.getTime()).toISOString();

const THURSDAY = new Date("2026-10-08T10:00:00Z");

const event = (id: number, start: string, end: string) => ({
  id,
  start_date: start,
  end_date: end,
});

describe("toCalendarView and parseDay", () => {
  it("falls back to the day view for anything unknown", () => {
    expect(toCalendarView("week")).toBe("week");
    expect(toCalendarView("month")).toBe("month");
    expect(toCalendarView("year")).toBe("day");
    expect(toCalendarView(null)).toBe("day");
  });

  it("reads the date param as an Amsterdam day, whatever the browser's zone", () => {
    expect(iso(parseDay("2026-10-08"))).toBe("2026-10-07T22:00:00.000Z");
    expect(dayKey(parseDay("tomorrow"))).toBe(dayKey(new Date()));
  });
});

describe("daysOfWeek", () => {
  it("runs Monday to Sunday in Amsterdam", () => {
    const days = daysOfWeek(THURSDAY).map((date) => day(date.toISOString()));

    expect(days).toEqual([
      "2026-10-05",
      "2026-10-06",
      "2026-10-07",
      "2026-10-08",
      "2026-10-09",
      "2026-10-10",
      "2026-10-11",
    ]);
  });
});

describe("weeksOfMonth", () => {
  it("covers the month in whole weeks", () => {
    const weeks = weeksOfMonth(THURSDAY);

    expect(weeks).toHaveLength(5);
    expect(weeks.every((week) => week.length === 7)).toBe(true);
    expect(day(weeks[0][0].toISOString())).toBe("2026-09-28");
    expect(day(weeks[4][6].toISOString())).toBe("2026-11-01");
  });
});

describe("movePeriod, periodStart and periodEnd", () => {
  it("steps by a day, a week or a month", () => {
    expect(day(movePeriod(THURSDAY, "day", 1).toISOString())).toBe(
      "2026-10-09",
    );
    expect(day(movePeriod(THURSDAY, "week", -1).toISOString())).toBe(
      "2026-10-01",
    );
    expect(day(movePeriod(THURSDAY, "month", 1).toISOString())).toBe(
      "2026-11-01",
    );
  });

  it("starts the month view on the Monday of its first week", () => {
    expect(day(periodStart(THURSDAY, "month").toISOString())).toBe(
      "2026-09-28",
    );
    expect(day(periodStart(THURSDAY, "week").toISOString())).toBe("2026-10-05");
  });

  it("ends the period at the end of its last Amsterdam day", () => {
    expect(iso(periodEnd(THURSDAY, "day"))).toBe("2026-10-08T21:59:59.999Z");
    expect(iso(periodEnd(THURSDAY, "week"))).toBe("2026-10-11T21:59:59.999Z");
    expect(iso(periodEnd(THURSDAY, "month"))).toBe("2026-11-01T22:59:59.999Z");
  });
});

describe("periodLabel", () => {
  it("names the period shown", () => {
    expect(periodLabel(THURSDAY, "month")).toBe("October 2026");
    expect(periodLabel(THURSDAY, "week")).toBe("5 – 11 October 2026");
    expect(periodLabel(new Date("2026-09-30T10:00:00Z"), "week")).toBe(
      "28 Sep – 4 Oct 2026",
    );
  });
});

describe("groupByDay", () => {
  it("puts an event on every Amsterdam day it covers, and not past midnight", () => {
    const festival = event(2, "2026-10-07T14:00:00Z", "2026-10-09T16:00:00Z");
    const lunch = event(1, "2026-10-08T10:00:00Z", "2026-10-08T14:00:00Z");
    const evening = event(3, "2026-10-07T20:00:00Z", "2026-10-07T22:00:00Z");

    expect(groupByDay([festival, evening, lunch])).toEqual(
      new Map([
        ["2026-10-07", [festival, evening]],
        ["2026-10-08", [festival, lunch]],
        ["2026-10-09", [festival]],
      ]),
    );
  });
});

describe("timeOnDay, formatTimeRange and formatEventWhen", () => {
  const festival = event(2, "2026-10-07T14:00:00Z", "2026-10-09T16:00:00Z");

  it("says when a multi-day event starts, runs and ends", () => {
    expect(timeOnDay(festival, new Date("2026-10-07T10:00:00Z"))).toBe("16:00");
    expect(timeOnDay(festival, THURSDAY)).toBe("all day");
    expect(timeOnDay(festival, new Date("2026-10-09T10:00:00Z"))).toBe(
      "until 18:00",
    );
    expect(formatTimeRange(festival)).toBe("Wed 7 Oct 16:00 – Fri 9 Oct 18:00");
    expect(formatEventWhen(festival)).toBe("Wed 7 Oct 16:00 – Fri 9 Oct 18:00");
  });

  it("keeps a one-day event to its hours", () => {
    const lunch = event(1, "2026-10-08T10:00:00Z", "2026-10-08T14:00:00Z");

    expect(formatTimeRange(lunch)).toBe("12:00 – 16:00");
    expect(formatEventWhen(lunch)).toBe("Thursday 08 October, 12:00 – 16:00");
  });

  it("keeps an evening that ends at midnight to one day", () => {
    const evening = event(3, "2026-10-08T16:00:00Z", "2026-10-08T22:00:00Z");

    expect(isMultiDay(evening)).toBe(false);
    expect(formatTimeRange(evening)).toBe("18:00 – 00:00");
  });
});

describe("shiftTimes", () => {
  const festival = event(2, "2026-10-07T14:00:00Z", "2026-10-09T16:00:00Z");

  it("uses the section's times when it has its own", () => {
    const setup = { start_date: "2026-10-07T10:00:00Z", end_date: null };

    expect(shiftTimes(festival, setup)).toEqual({
      start_date: "2026-10-07T10:00:00Z",
      end_date: "2026-10-09T16:00:00Z",
    });
  });

  it("falls back to the event's times", () => {
    expect(shiftTimes(festival, null)).toEqual({
      start_date: festival.start_date,
      end_date: festival.end_date,
    });
  });
});
