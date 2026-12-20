import { tz } from "@date-fns/tz";
import {
  addDays,
  addMonths,
  eachDayOfInterval,
  endOfDay,
  endOfMonth,
  endOfWeek,
  isSameDay,
  isSameMonth,
  isValid,
  parse,
  startOfDay,
  startOfMonth,
  startOfWeek,
  subMilliseconds,
} from "date-fns";
import { format, TIME_ZONE } from "@/utils/tz-format";

export const CALENDAR_VIEWS = ["day", "week", "month"] as const;
export type CalendarView = (typeof CALENDAR_VIEWS)[number];

export const toCalendarView = (value: string | null) =>
  CALENDAR_VIEWS.find((view) => view === value) ?? "day";

type EventTimes = { start_date: Date | string; end_date: Date | string };

const inAmsterdam = { in: tz(TIME_ZONE), weekStartsOn: 1 } as const;

export const today = () => startOfDay(new Date(), inAmsterdam);

export const dayKey = (day: Date) => format(day, "yyyy-MM-dd");

export const parseDay = (value: string | null) => {
  if (!value) return today();

  const parsed = parse(value, "yyyy-MM-dd", new Date(), inAmsterdam);
  return isValid(parsed) ? parsed : today();
};

export const daysBetween = (start: Date, end: Date) =>
  eachDayOfInterval({ start, end }, inAmsterdam);

export const isSameCalendarDay = (left: Date | string, right: Date | string) =>
  isSameDay(left, right, inAmsterdam);

export const isSameCalendarMonth = (left: Date, right: Date) =>
  isSameMonth(left, right, inAmsterdam);

export const daysOfWeek = (date: Date) =>
  eachDayOfInterval(
    {
      start: startOfWeek(date, inAmsterdam),
      end: endOfWeek(date, inAmsterdam),
    },
    inAmsterdam,
  );

export const weeksOfMonth = (date: Date) => {
  const days = eachDayOfInterval(
    {
      start: startOfWeek(startOfMonth(date, inAmsterdam), inAmsterdam),
      end: endOfWeek(endOfMonth(date, inAmsterdam), inAmsterdam),
    },
    inAmsterdam,
  );

  return Array.from({ length: days.length / 7 }, (_, week) =>
    days.slice(week * 7, week * 7 + 7),
  );
};

export const periodStart = (date: Date, view: CalendarView) => {
  if (view === "week") return startOfWeek(date, inAmsterdam);
  if (view === "month") return weeksOfMonth(date)[0][0];
  return startOfDay(date, inAmsterdam);
};

export const periodEnd = (date: Date, view: CalendarView) => {
  if (view === "week") return endOfWeek(date, inAmsterdam);
  if (view === "month") {
    return endOfWeek(endOfMonth(date, inAmsterdam), inAmsterdam);
  }
  return endOfDay(date, inAmsterdam);
};

export const movePeriod = (date: Date, view: CalendarView, step: number) => {
  if (view === "week") return addDays(date, step * 7, inAmsterdam);
  if (view === "month") {
    return addMonths(startOfMonth(date, inAmsterdam), step, inAmsterdam);
  }
  return addDays(date, step, inAmsterdam);
};

export const periodLabel = (date: Date, view: CalendarView) => {
  if (view === "month") return format(date, "MMMM yyyy");
  if (view === "day") return format(date, "EEEE d MMMM yyyy");

  const days = daysOfWeek(date);
  const first = days[0];
  const last = days[6];

  if (isSameCalendarMonth(first, last)) {
    return `${format(first, "d")} – ${format(last, "d MMMM yyyy")}`;
  }
  return `${format(first, "d MMM")} – ${format(last, "d MMM yyyy")}`;
};

// Expects events sorted by start date, and keeps that order on every day
export const groupByDay = <T extends EventTimes>(events: T[]) => {
  const byDay = new Map<string, T[]>();

  for (const event of events) {
    // An event ending at midnight doesn't reach into the next day
    const lastDay = dayKey(new Date(new Date(event.end_date).getTime() - 1));
    for (
      let day = new Date(event.start_date);
      dayKey(day) <= lastDay;
      day = addDays(day, 1, inAmsterdam)
    ) {
      byDay.set(dayKey(day), [...(byDay.get(dayKey(day)) ?? []), event]);
    }
  }

  return byDay;
};

// A section with its own times is a shift inside the event
export const shiftTimes = <T extends Date | string>(
  event: { start_date: T; end_date: T },
  section?: { start_date?: T | null; end_date?: T | null } | null,
) => ({
  start_date: section?.start_date ?? event.start_date,
  end_date: section?.end_date ?? event.end_date,
});

// ISO 8601 also allows "--" here, and Payload's JSON queries refuse "/"
export const isoInterval = (start: Date | string, end: Date | string) =>
  `${new Date(start).toISOString()}--${new Date(end).toISOString()}`;

export const isMultiDay = (event: EventTimes) =>
  !isSameCalendarDay(event.start_date, subMilliseconds(event.end_date, 1));

export const timeOnDay = (event: EventTimes, day: Date) => {
  if (isSameCalendarDay(event.start_date, day)) {
    return format(event.start_date, "HH:mm");
  }
  if (isSameCalendarDay(event.end_date, day)) {
    return `until ${format(event.end_date, "HH:mm")}`;
  }
  return "all day";
};

export const formatTimeRange = (event: EventTimes) => {
  if (isMultiDay(event)) {
    return `${format(event.start_date, "EEE d MMM HH:mm")} – ${format(event.end_date, "EEE d MMM HH:mm")}`;
  }
  return `${format(event.start_date, "HH:mm")} – ${format(event.end_date, "HH:mm")}`;
};

export const formatEventWhen = (event: EventTimes) => {
  if (isMultiDay(event)) return formatTimeRange(event);
  return `${format(event.start_date, "iiii dd MMMM")}, ${formatTimeRange(event)}`;
};
