import type { Payload } from "payload";
import { relationId } from "@/lib/relations";
import type { User } from "@/payload-types";

export const trainerSkillId = async (payload: Payload) => {
  const { trainerSkill } = await payload.findGlobal({
    slug: "volunteer-settings",
    depth: 0,
    select: { trainerSkill: true },
  });

  return trainerSkill ? relationId(trainerSkill) : null;
};

// A set, so the trainer skill itself needs its one award only
export const skillsToTrain = async (payload: Payload, skillId: number) => {
  const trainerSkill = await trainerSkillId(payload);

  return trainerSkill ? [...new Set([trainerSkill, skillId])] : null;
};

export const canTrain = async (
  payload: Payload,
  user: User,
  skillId: number,
) => {
  if (user.roles === "admin") {
    return true;
  }

  const skillIds = await skillsToTrain(payload, skillId);

  if (!skillIds) {
    return false;
  }

  const awards = await payload.count({
    collection: "skill-awards",
    where: { user: { equals: user.id }, skill: { in: skillIds } },
  });

  return awards.totalDocs === skillIds.length;
};
