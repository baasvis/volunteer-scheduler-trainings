import type { Payload } from "payload";
import { relationIds } from "@/lib/relations";
import { type MarkKey, toMarkKey } from "./marks";

export type Need = { id: number; title: string; badge: MarkKey };

// Signed out, every training counts as missing.
export const missingTrainings = async (
  payload: Payload,
  skillIds: number[],
  userId?: number,
) => {
  const ids = [...new Set(skillIds)];
  const missing = new Map<number, Need>();

  if (ids.length === 0) {
    return missing;
  }

  const skills = await payload.find({
    collection: "skills",
    where: { id: { in: ids }, active: { equals: true } },
    limit: ids.length,
    depth: 0,
    select: { title: true, badge: true },
  });

  for (const { id, title, badge } of skills.docs) {
    missing.set(id, { id, title, badge: toMarkKey(badge) });
  }

  if (userId === undefined) {
    return missing;
  }

  const awards = await payload.find({
    collection: "skill-awards",
    where: { user: { equals: userId }, skill: { in: ids } },
    limit: ids.length,
    depth: 0,
    select: { skill: true },
  });

  for (const skillId of relationIds(awards.docs.map((award) => award.skill))) {
    missing.delete(skillId);
  }

  return missing;
};
