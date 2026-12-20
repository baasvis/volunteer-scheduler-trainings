import type { Milestone } from "./settings";
import type { SkillSummary } from "./types";

export const milestoneProgress = (
  totalShifts: number,
  milestones: Milestone[],
) => {
  const next =
    milestones.find((milestone) => milestone.shifts > totalShifts) ?? null;
  return {
    earned: milestones.filter((milestone) => milestone.shifts <= totalShifts),
    next,
    toNext: next ? next.shifts - totalShifts : 0,
  };
};

export const milestonesCrossed = (
  before: number,
  after: number,
  milestones: Milestone[],
) =>
  milestones.filter(
    (milestone) => milestone.shifts > before && milestone.shifts <= after,
  );

type LockedSkill = {
  skill: SkillSummary;
  shiftsToGo: number;
  missing: SkillSummary[];
};

export const skillProgress = (
  skills: SkillSummary[],
  earnedIds: Set<number>,
  totalShifts: number,
) => {
  const byId = new Map(skills.map((skill) => [skill.id, skill]));
  const result = {
    earned: [] as SkillSummary[],
    ready: [] as SkillSummary[],
    locked: [] as LockedSkill[],
  };

  for (const skill of skills) {
    if (earnedIds.has(skill.id)) {
      result.earned.push(skill);
      continue;
    }

    // A retired skill stays visible only to those who already have it
    if (!skill.active) continue;

    const missing = skill.prerequisiteIds
      .filter((id) => !earnedIds.has(id))
      .map((id) => byId.get(id))
      .filter((prerequisite) => prerequisite !== undefined);
    const shiftsToGo = Math.max(0, skill.inviteAfterShifts - totalShifts);

    if (missing.length === 0 && shiftsToGo === 0) result.ready.push(skill);
    else result.locked.push({ skill, shiftsToGo, missing });
  }

  return result;
};

export const unlockNote = ({ shiftsToGo, missing }: LockedSkill) => {
  const conditions: string[] = [];

  if (shiftsToGo > 0) {
    conditions.push(
      `after ${shiftsToGo} more ${shiftsToGo === 1 ? "shift" : "shifts"}`,
    );
  }

  if (missing.length > 0) {
    conditions.push(`after ${missing.map((skill) => skill.title).join(", ")}`);
  }

  return conditions.join(" and ");
};
