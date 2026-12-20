import config from "@payload-config";
import { getPayload } from "payload";
import { skillProgress } from "@/lib/engagement/badges";
import {
  loadAwards,
  loadNextTrainings,
  loadShifts,
  loadSkills,
} from "@/lib/engagement/load";
import { toMarkKey } from "@/lib/engagement/marks";
import { summarize } from "@/lib/engagement/shifts";
import { photoPath } from "@/lib/trainings/photos";
import { isTickedByBoth, isTrainingStep } from "@/lib/trainings/steps";
import type { TrainingStepTick } from "@/payload-types";

export type SkillGuide = NonNullable<Awaited<ReturnType<typeof getSkillGuide>>>;
export type GuideSection = SkillGuide["sections"][number];

export const getSkillGuide = async (skillId: number, userId: number) => {
  const now = new Date();
  const payload = await getPayload({ config });
  const [skill, skills, shifts, awards, ticks] = await Promise.all([
    payload.findByID({
      collection: "skills",
      id: skillId,
      depth: 1,
      disableErrors: true,
      select: {
        title: true,
        badge: true,
        description: true,
        goal: true,
        length: true,
        trainingType: true,
        facts: true,
        steps: true,
        notionPageId: true,
        prerequisites: true,
      },
      populate: {
        skills: { title: true, badge: true },
      },
    }),
    loadSkills(payload),
    loadShifts(payload, { userId }),
    loadAwards(payload, { userId }),
    payload.find({
      collection: "training-step-ticks",
      where: { user: { equals: userId }, skill: { equals: skillId } },
      limit: 100,
      depth: 0,
      select: { step: true, learnerTickedAt: true, trainerTickedAt: true },
    }),
  ]);

  if (!skill) {
    return null;
  }

  const progress = skillProgress(
    skills,
    new Set(awards.map((award) => award.skillId)),
    summarize(userId, shifts, now).totalShifts,
  );
  const ready = progress.ready.some((candidate) => candidate.id === skillId);
  const nextTrainings = ready
    ? await loadNextTrainings(
        payload,
        [skillId],
        now,
        shifts.map((shift) => shift.eventId),
      )
    : undefined;

  const sections = (skill.steps ?? []).map((section) => {
    const tick = ticks.docs.find((doc) => doc.step === section.title);

    return {
      ...section,
      heading: headingOf(section.title),
      photos: section.photos?.flatMap(({ notionBlockId, url, caption }) => {
        if (notionBlockId) return [{ src: photoPath(notionBlockId), caption }];
        if (url) return [{ src: url, caption }];
        return [];
      }),
      isStep: isTrainingStep(section.title),
      isMustList: MUST_LIST.test(section.title.trim()),
      learnerTicked: Boolean(tick?.learnerTickedAt),
      trainerTicked: Boolean(tick?.trainerTickedAt),
      state: stepState(tick),
    };
  });

  return {
    ...skill,
    badge: toMarkKey(skill.badge),
    facts: skill.facts?.map((fact) => ({
      ...fact,
      value: fact.value.replace(/\*\*|__/g, ""),
    })),
    sections,
    steps: sections.filter((section) => section.isStep),
    prerequisites: (skill.prerequisites ?? [])
      .filter((prerequisite) => typeof prerequisite === "object")
      .map((prerequisite) => ({
        id: prerequisite.id,
        title: prerequisite.title,
        badge: toMarkKey(prerequisite.badge),
      })),
    earned: progress.earned.some((earned) => earned.id === skillId),
    next: nextTrainings?.get(skillId),
    locked: progress.locked.find((locked) => locked.skill.id === skillId),
  };
};

// "Step 2: Start up" is shown as "Start up" next to its number
const headingOf = (title: string) =>
  title.replace(/^step\s*\d+\s*[.:)\-–]?\s*/i, "").trim() || title;

// "Never miss these" is the older title of "The 4 most important points"
const MUST_LIST = /^(never miss|(the )?(\d+ )?most important)/i;

export const stepState = (
  tick?: Pick<TrainingStepTick, "step" | "learnerTickedAt" | "trainerTickedAt">,
) => {
  if (!tick) return "open";
  if (isTickedByBoth(tick)) return "done";
  if (tick.learnerTickedAt || tick.trainerTickedAt) return "half";
  return "open";
};
