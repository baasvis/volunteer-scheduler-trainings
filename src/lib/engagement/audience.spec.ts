import { describe, expect, it } from "bun:test";
import { addHours } from "date-fns";
import { describeAudience, matchesAudience } from "./audience";
import { regularStatus } from "./regular";
import { DAY_MS, summarize } from "./shifts";

const NOW = new Date("2026-10-07T12:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

const shift = (start: Date, roleTitle = "Kitchen") => ({
  signupId: 1,
  userId: 1,
  eventId: 1,
  eventTitle: "Lunch",
  start,
  end: addHours(start, 3),
  roleTitle,
  tagIds: [],
  skillIds: [],
  attendance: null,
});

const record = (
  starts: Date[],
  skillIds: number[] = [],
  isRegular = false,
) => ({
  volunteer: {
    id: 1,
    preferredName: "Volunteer 1",
    email: "v1@example.org",
    phoneNumber: null,
    createdAt: ago(400),
    regularOverride: "auto" as const,
  },
  summary: summarize(
    1,
    starts.map((start) => shift(start)),
    NOW,
  ),
  skillIds: new Set(skillIds),
  regular: regularStatus(
    starts,
    { regularMinShifts: 4, regularWindowDays: 60 },
    isRegular ? "always" : "never",
    NOW,
  ),
});

describe("matchesAudience", () => {
  it("matches everyone with an empty filter", () => {
    expect(matchesAudience(record([]), {}, NOW)).toBe(true);
  });

  it("filters on number of shifts, including people who never came", () => {
    expect(matchesAudience(record([]), { maxShifts: 0 }, NOW)).toBe(true);
    expect(matchesAudience(record([]), { minShifts: 1 }, NOW)).toBe(false);
  });

  it("finds lapsed volunteers but not people who never came", () => {
    const filter = { inactiveForDays: 30 };

    expect(matchesAudience(record([ago(45)]), filter, NOW)).toBe(true);
    expect(matchesAudience(record([ago(5)]), filter, NOW)).toBe(false);
    expect(matchesAudience(record([]), filter, NOW)).toBe(false);
  });

  it("filters on skills and regular status", () => {
    const regular = record([ago(1)], [1], true);

    expect(matchesAudience(regular, { hasSkills: [1] }, NOW)).toBe(true);
    expect(matchesAudience(regular, { lacksSkills: [1] }, NOW)).toBe(false);
    expect(matchesAudience(regular, { regulars: "exclude" }, NOW)).toBe(false);
  });

  it("matches a Tuesday shift in Amsterdam time", () => {
    const lateMonday = new Date("2026-09-28T23:30:00Z");
    const coordinator = {
      ...record([]),
      summary: summarize(1, [shift(lateMonday, "Shift coordinator")], NOW),
    };
    const didShift = { roleContains: "coordinator", withinDays: 90 };

    expect(
      matchesAudience(
        coordinator,
        { didShift: { ...didShift, weekday: "tuesday" } },
        NOW,
      ),
    ).toBe(true);
    expect(
      matchesAudience(
        coordinator,
        { didShift: { ...didShift, weekday: "monday" } },
        NOW,
      ),
    ).toBe(false);
    expect(
      matchesAudience(
        coordinator,
        { didShift: { ...didShift, withinDays: 5 } },
        NOW,
      ),
    ).toBe(false);
  });
});

describe("describeAudience", () => {
  it("describes the filter in words", () => {
    const names = { skills: new Map([[2, "Kitchen"]]), tags: new Map() };

    expect(
      describeAudience(
        { minShifts: 3, lacksSkills: [2], didShift: { weekday: "sunday" } },
        names,
      ),
    ).toBe(
      "Volunteers who did at least 3 shifts, and do not have Kitchen, and did a shift on a Sunday",
    );
    expect(describeAudience({}, names)).toBe("Every volunteer with an account");
  });
});
