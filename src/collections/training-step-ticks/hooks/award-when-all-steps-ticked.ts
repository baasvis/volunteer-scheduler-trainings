import type { TrainingStepTick } from "@payload-types";
import type { CollectionAfterChangeHook } from "payload";
import { relationId } from "@/lib/relations";
import {
  allStepsTicked,
  isTickedByBoth,
  isTrainingStep,
} from "@/lib/trainings/steps";

// In a hook, not the tick action, so ticks added in the admin award it too.
export const awardWhenAllStepsTicked: CollectionAfterChangeHook<
  TrainingStepTick
> = async ({ doc, req }) => {
  if (!isTickedByBoth(doc)) {
    return doc;
  }

  const userId = relationId(doc.user);
  const skillId = relationId(doc.skill);

  const awarded = await req.payload.count({
    collection: "skill-awards",
    where: { user: { equals: userId }, skill: { equals: skillId } },
    req,
  });

  if (awarded.totalDocs > 0) {
    return doc;
  }

  const skill = await req.payload.findByID({
    collection: "skills",
    id: skillId,
    depth: 0,
    select: { steps: { title: true } },
    req,
  });
  const steps = (skill.steps ?? [])
    .map((step) => step.title)
    .filter(isTrainingStep);

  if (steps.length === 0) {
    return doc;
  }

  const ticks = await req.payload.find({
    collection: "training-step-ticks",
    where: {
      user: { equals: userId },
      skill: { equals: skillId },
      step: { in: steps },
    },
    pagination: false,
    depth: 0,
    req,
  });

  if (!allStepsTicked(steps, ticks.docs)) {
    return doc;
  }

  // Without req, so a double tick can't roll back the tick; an award may outlive a rolled-back tick
  try {
    await req.payload.create({
      collection: "skill-awards",
      data: {
        user: userId,
        skill: skillId,
        source: "steps",
        awardedAt: new Date().toISOString(),
      },
    });
  } catch (err) {
    const created = await req.payload.count({
      collection: "skill-awards",
      where: { user: { equals: userId }, skill: { equals: skillId } },
    });
    if (created.totalDocs === 0) throw err;
  }

  return doc;
};
