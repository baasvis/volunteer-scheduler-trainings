import config from "@payload-config";
import { getPayload } from "payload";
import { relationId } from "@/lib/relations";
import { canTrain } from "@/lib/trainings/can-train";
import type { User } from "@/payload-types";

export type LearnerSignOff = NonNullable<
  Awaited<ReturnType<typeof getLearnerSignOff>>
>;

type Learner = { id: number; name: string; done: boolean };

// The most recent learners, enough to find the one in front of you
const MAX_LEARNERS = 12;

export const getLearnerSignOff = async (
  user: User,
  skillId: number,
  learnerId?: number,
) => {
  const payload = await getPayload({ config });

  if (!(await canTrain(payload, user, skillId))) {
    return null;
  }

  const ticks = await payload.find({
    collection: "training-step-ticks",
    where: { skill: { equals: skillId }, user: { not_equals: user.id } },
    sort: "-updatedAt",
    limit: 200,
    depth: 1,
    select: { user: true },
    populate: { users: { preferredName: true } },
  });

  const learners = new Map<number, Learner>();
  for (const tick of ticks.docs) {
    if (learners.size === MAX_LEARNERS) {
      break;
    }
    if (typeof tick.user === "object" && !learners.has(tick.user.id)) {
      learners.set(tick.user.id, {
        id: tick.user.id,
        name: tick.user.preferredName,
        done: false,
      });
    }
  }

  if (learners.size > 0) {
    const awards = await payload.find({
      collection: "skill-awards",
      where: {
        skill: { equals: skillId },
        user: { in: [...learners.keys()] },
      },
      pagination: false,
      depth: 0,
      select: { user: true },
    });
    for (const award of awards.docs) {
      const learner = learners.get(relationId(award.user));
      if (learner) {
        learner.done = true;
      }
    }
  }

  const learner = learnerId ? learners.get(learnerId) : undefined;

  if (!learner) {
    return { learners: [...learners.values()] };
  }

  const learnerTicks = await payload.find({
    collection: "training-step-ticks",
    where: { user: { equals: learner.id }, skill: { equals: skillId } },
    limit: 100,
    depth: 0,
    select: { step: true, learnerTickedAt: true, trainerTickedAt: true },
  });

  return {
    learners: [...learners.values()],
    learner: { ...learner, ticks: learnerTicks.docs },
  };
};
