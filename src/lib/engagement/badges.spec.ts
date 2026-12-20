import { describe, expect, it } from "bun:test";
import { milestoneProgress, milestonesCrossed, skillProgress } from "./badges";
import { DEFAULT_SETTINGS } from "./settings";
import type { SkillSummary } from "./types";

const milestones = DEFAULT_SETTINGS.milestones;

const skill = (id: number, overrides: Partial<SkillSummary> = {}) => ({
  id,
  title: `Skill ${id}`,
  badge: "star" as const,
  prerequisiteIds: [],
  inviteAfterShifts: 0,
  active: true,
  sections: [],
  locationIds: [],
  length: null,
  sortOrder: null,
  written: true,
  ...overrides,
});

describe("milestoneProgress", () => {
  it("reports earned milestones and the next one", () => {
    const progress = milestoneProgress(7, milestones);
    expect(progress.earned.map((milestone) => milestone.shifts)).toEqual([
      1, 5,
    ]);
    expect(progress.next).toEqual(milestones[2]);
    expect(progress.toNext).toBe(3);
  });
});

describe("milestonesCrossed", () => {
  it("finds milestones crossed by one more shift", () => {
    expect(
      milestonesCrossed(4, 5, milestones).map((milestone) => milestone.shifts),
    ).toEqual([5]);
    expect(milestonesCrossed(5, 6, milestones)).toEqual([]);
  });
});

describe("skillProgress", () => {
  it("leaves an inactive skill out, unless the volunteer has it", () => {
    const progress = skillProgress(
      [skill(1, { active: false }), skill(2, { active: false }), skill(3)],
      new Set([1]),
      0,
    );
    expect(progress.earned.map((s) => s.id)).toEqual([1]);
    expect(progress.ready.map((s) => s.id)).toEqual([3]);
    expect(progress.locked).toEqual([]);
  });

  it("sorts skills into earned, ready and locked", () => {
    const skills = [
      skill(1),
      skill(2, { prerequisiteIds: [1], inviteAfterShifts: 3 }),
      skill(3, { prerequisiteIds: [2], inviteAfterShifts: 10 }),
      skill(4, { prerequisiteIds: [1] }),
    ];
    const progress = skillProgress(skills, new Set([1]), 2);
    expect(progress.earned.map((earned) => earned.id)).toEqual([1]);
    expect(progress.ready.map((ready) => ready.id)).toEqual([4]);
    expect(
      progress.locked.map((locked) => [
        locked.skill.id,
        locked.shiftsToGo,
        locked.missing.map((missing) => missing.id),
      ]),
    ).toEqual([
      [2, 1, []],
      [3, 8, [2]],
    ]);
  });
});
