import { describe, expect, it } from "bun:test";
import { addHours } from "date-fns";
import { DAY_MS, formatDay, isAttended, monthKeyOf, summarize } from "./shifts";
import type { ShiftRecord } from "./types";

const NOW = new Date("2026-10-07T12:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

const shift = (daysAgo: number, overrides: Partial<ShiftRecord> = {}) => ({
  signupId: 1,
  userId: 1,
  eventId: 1,
  eventTitle: "Lunch",
  start: ago(daysAgo),
  end: addHours(ago(daysAgo), 3),
  roleTitle: "Kitchen",
  tagIds: [],
  skillIds: [],
  attendance: null,
  ...overrides,
});

describe("isAttended", () => {
  it("counts an unmarked shift only once it is over", () => {
    expect(isAttended(shift(1), NOW)).toBe(true);
    expect(isAttended(shift(-1), NOW)).toBe(false);
  });

  it("never counts a no-show and always counts a marked attendee", () => {
    expect(isAttended(shift(1, { attendance: "no-show" }), NOW)).toBe(false);
    expect(isAttended(shift(-1, { attendance: "attended" }), NOW)).toBe(true);
  });
});

describe("summarize", () => {
  it("counts attended shifts, no-shows and upcoming separately", () => {
    const summary = summarize(
      1,
      [
        shift(100),
        shift(40),
        shift(10),
        shift(5, { attendance: "no-show" }),
        shift(-3),
        shift(2, { userId: 2 }),
      ],
      NOW,
    );
    expect(summary.totalShifts).toBe(3);
    expect(summary.shiftsLast30).toBe(1);
    expect(summary.shiftsLast90).toBe(2);
    expect(summary.noShows).toBe(1);
    expect(summary.upcoming).toHaveLength(1);
    expect(summary.firstShift).toEqual(ago(100));
    expect(summary.lastShift).toEqual(ago(10));
  });

  it("summarizes someone who never did a shift", () => {
    const summary = summarize(2, [shift(1)], NOW);
    expect(summary.totalShifts).toBe(0);
    expect(summary.lastShift).toBeNull();
  });
});

describe("dates", () => {
  it("uses the Amsterdam calendar, not UTC", () => {
    const lateEvening = new Date("2026-09-30T22:30:00Z");
    expect(formatDay(lateEvening, "yyyy-MM-dd")).toBe("2026-10-01");
    expect(formatDay(lateEvening)).toBe("1 Oct 2026");
    expect(monthKeyOf(lateEvening)).toBe("2026-10");
  });

  it("formats a missing date as null", () => {
    expect(formatDay(null)).toBeNull();
  });
});
