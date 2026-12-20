import { format } from "@/utils/tz-format";
import type { ShiftRecord } from "./types";

export const DAY_MS = 24 * 60 * 60 * 1000;

export const daysAgo = (now: Date, days: number) =>
  new Date(now.getTime() - days * DAY_MS);

export const formatDay = (
  date: Date | null | undefined,
  pattern = "d MMM yyyy",
) => (date ? format(date, pattern) : null);

export const monthKeyOf = (date: Date) => format(date, "yyyy-MM");

// Unmarked shifts count once over, so coordinators only have to mark no-shows
export const isAttended = (shift: ShiftRecord, now: Date) => {
  if (shift.attendance === "no-show") return false;
  if (shift.attendance === "attended") return true;
  return shift.end.getTime() <= now.getTime();
};

export const summarize = (
  userId: number,
  shifts: ShiftRecord[] = [],
  now: Date,
) => {
  const mine = shifts
    .filter((shift) => shift.userId === userId)
    .sort((a, b) => a.start.getTime() - b.start.getTime());

  const attended = mine.filter((shift) => isAttended(shift, now));
  const since30 = daysAgo(now, 30).getTime();
  const since90 = daysAgo(now, 90).getTime();

  return {
    userId,
    attended,
    totalShifts: attended.length,
    shiftsLast30: attended.filter((shift) => shift.start.getTime() >= since30)
      .length,
    shiftsLast90: attended.filter((shift) => shift.start.getTime() >= since90)
      .length,
    noShows: mine.filter((shift) => shift.attendance === "no-show").length,
    upcoming: mine.filter(
      (shift) =>
        shift.end.getTime() > now.getTime() && shift.attendance !== "no-show",
    ),
    firstShift: attended[0]?.start ?? null,
    lastShift: attended.at(-1)?.start ?? null,
  };
};

export type VolunteerSummary = ReturnType<typeof summarize>;
