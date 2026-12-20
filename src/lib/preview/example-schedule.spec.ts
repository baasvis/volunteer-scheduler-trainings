import { describe, expect, it } from "bun:test";
import { DAY_MS } from "@/lib/engagement/shifts";
import { weekdayOf } from "./day-time";
import {
  EXAMPLE_WEEK,
  placeFor,
  planExampleSchedule,
  SESSION_SLOT,
  WEEKLY_SESSIONS,
} from "./example-schedule";
import { PLACEHOLDER_TRAININGS } from "./placeholder-trainings";

const FROM_NOTION = [
  "Dishwasher",
  "Tebi: the till",
  "Foodplanner",
  "Atmosphere: lights, music and heating",
  "Closing West: front of house (concept)",
];

const NOW = new Date("2026-12-09T15:00:00+01:00");

describe("EXAMPLE_WEEK", () => {
  it("needs only trainings that exist, and leaves each shift a role open to learners", () => {
    const titles = [
      ...PLACEHOLDER_TRAININGS.map((placeholder) => placeholder.title),
      ...FROM_NOTION,
    ];
    const roles = EXAMPLE_WEEK.map((shift) =>
      shift.sections.flatMap((section) => section.roles),
    );
    const needed = roles.flat().flatMap((role) => role.needs ?? []);

    expect(titles).toEqual(expect.arrayContaining(needed));
    expect(titles).toEqual(expect.arrayContaining(WEEKLY_SESSIONS));
    for (const shiftRoles of roles) {
      expect(shiftRoles.some((role) => role.needs === undefined)).toBe(true);
    }
  });
});

describe("planExampleSchedule", () => {
  const planned = planExampleSchedule(NOW);

  it("plans only from now on, shifts for three weeks", () => {
    const shifts = planned.filter((event) => event.tag !== "Training");
    const last = Math.max(...shifts.map((event) => event.start.getTime()));

    expect(planned.every((event) => event.start > NOW)).toBe(true);
    expect(last - NOW.getTime()).toBeLessThanOrEqual(22 * DAY_MS);
    expect(shifts[0].title).toBe("🛎️ Evening Service");
  });

  it("puts the five sessions in order on the fixed weekly slot", () => {
    const sessions = planned.filter((event) => event.tag === "Training");

    expect(sessions.map((session) => session.title)).toEqual(WEEKLY_SESSIONS);
    for (const session of sessions) {
      expect(session.skill).toBe(session.title);
      expect(weekdayOf(session.start)).toBe(SESSION_SLOT.weekday);
    }
    expect(sessions[0].start.getTime()).toBe(Date.parse("2026-12-10T17:00Z"));
    expect(sessions[0].end.getTime()).toBe(Date.parse("2026-12-10T18:00Z"));
  });
});

describe("placeFor", () => {
  const event = (id: number, day: string, title: string, tag: string) => ({
    id,
    title,
    start: new Date(day),
    tag,
    open: [{ role: id * 10, room: 1 }],
    people: new Set<number>(),
  });

  it("finds the first shift from that day with room, once per person, or the session on the subject", () => {
    const created = [
      event(1, "2026-12-10T17:00:00Z", "Shift", "Serving"),
      event(2, "2026-12-11T17:00:00Z", "Shift", "Serving"),
      event(3, "2026-12-03T15:00:00Z", "Food safety", "Training"),
    ];
    const day = new Date("2026-12-10T00:00:00Z");

    expect(placeFor(created, day, undefined, 7)).toEqual({
      event: 1,
      role: 10,
    });
    expect(placeFor(created, day, undefined, 8)).toEqual({
      event: 2,
      role: 20,
    });
    expect(placeFor(created, day, undefined, 9)).toBeNull();
    expect(placeFor(created, day, "Food safety", 7)).toEqual({
      event: 3,
      role: 30,
    });
  });
});
