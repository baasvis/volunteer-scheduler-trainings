import { expect, test } from "bun:test";
import { addHours } from "date-fns";
import { computeInsights } from "./insights";
import { regularStatus } from "./regular";
import { DEFAULT_SETTINGS } from "./settings";
import { DAY_MS, summarize } from "./shifts";
import type { ShiftRecord, SkillSummary } from "./types";

const NOW = new Date("2026-10-07T12:00:00Z");
const ago = (days: number) => new Date(NOW.getTime() - days * DAY_MS);

const shift = (
  userId: number,
  start: Date,
  overrides: Partial<ShiftRecord> = {},
) => ({
  signupId: 1,
  userId,
  eventId: 1,
  eventTitle: "Lunch",
  start,
  end: addHours(start, 3),
  roleTitle: "Kitchen",
  tagIds: [],
  skillIds: [],
  attendance: null,
  ...overrides,
});

const insightsFor = (
  userIds: number[],
  shifts: ShiftRecord[],
  {
    now = NOW,
    skills = [] as SkillSummary[],
    skillIdsByUser = new Map<number, number[]>(),
  } = {},
) =>
  computeInsights({
    records: userIds.map((userId) => ({
      volunteer: {
        id: userId,
        preferredName: `Volunteer ${userId}`,
        email: `v${userId}@example.org`,
        phoneNumber: null,
        createdAt: new Date("2025-01-01T12:00:00Z"),
        regularOverride: "auto" as const,
      },
      summary: summarize(userId, shifts, now),
      skillIds: new Set(skillIdsByUser.get(userId)),
      regular: regularStatus([], DEFAULT_SETTINGS, "auto", now),
    })),
    shifts,
    skills,
    settings: DEFAULT_SETTINGS,
    now,
  });

const skill: SkillSummary = {
  id: 1,
  title: "Basics",
  badge: "star",
  prerequisiteIds: [],
  inviteAfterShifts: 0,
  active: true,
  sections: [],
  locationIds: [],
  length: null,
  sortOrder: null,
  written: true,
};

test("measures return rate, cohorts, no-shows and lapsed volunteers", () => {
  const shifts = [
    shift(1, new Date("2026-07-10T10:00:00Z")),
    shift(1, new Date("2026-08-01T10:00:00Z")),
    shift(1, new Date("2026-10-01T10:00:00Z")),
    shift(2, new Date("2026-07-20T10:00:00Z")),
    ...[150, 120, 100, 80, 60].map((days) => shift(3, ago(days))),
    shift(4, ago(7), { attendance: "no-show" }),
  ];

  const insights = insightsFor([1, 2, 3, 4, 5], shifts);

  expect(insights.funnel.slice(0, 3).map((step) => step.count)).toEqual([
    5, 3, 2,
  ]);
  expect(insights.totals.active30).toBe(1);
  expect(insights.returnRate).toEqual({
    eligible: 3,
    returned: 2,
    rate: 2 / 3,
  });
  expect(insights.cohorts).toContainEqual({
    month: "2026-07",
    size: 2,
    stillComing: [1, 0, 1],
  });
  expect(insights.noShows90.noShows).toBe(1);
  expect(insights.lapsed.map((lapsed) => lapsed.volunteer.id)).toEqual([3]);
});

test("does month arithmetic across a year boundary", () => {
  const shifts = [
    shift(1, new Date("2026-11-10T10:00:00Z")),
    shift(1, new Date("2026-12-10T10:00:00Z")),
    shift(2, new Date("2026-12-20T10:00:00Z")),
  ];

  const insights = insightsFor([1, 2], shifts, {
    now: new Date("2027-01-15T12:00:00Z"),
  });

  expect(insights.activity[0].month).toBe("2026-02");
  expect(insights.activity[11].month).toBe("2027-01");
  expect(insights.totals.newLastMonth).toBe(1);
  expect(insights.cohorts).toContainEqual({
    month: "2026-11",
    size: 1,
    stillComing: [1, 0, null],
  });
});

test("counts who has each skill, who is ready for it, and who coordinated", () => {
  const lead = {
    ...skill,
    id: 2,
    prerequisiteIds: [1],
    inviteAfterShifts: 3,
  };
  const shifts = [
    ...[30, 20, 10].map((days) => shift(1, ago(days))),
    shift(2, ago(5)),
    shift(3, ago(3), { roleTitle: "Shift Coordinator" }),
    shift(3, new Date(NOW.getTime() + DAY_MS)),
  ];

  const insights = insightsFor([1, 2, 3], shifts, {
    skills: [skill, lead],
    skillIdsByUser: new Map([[1, [1]]]),
  });

  expect(insights.skillDemand).toEqual([
    { skill, have: 1, ready: 2, readySoon: 1 },
    { skill: lead, have: 0, ready: 1, readySoon: 0 },
  ]);
  expect(insights.funnel.at(-1)).toEqual({
    label: "Coordinated a shift",
    count: 1,
  });
});
