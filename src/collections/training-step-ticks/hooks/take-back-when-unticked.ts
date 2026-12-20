import type { TrainingStepTick } from "@payload-types";
import type { CollectionAfterChangeHook } from "payload";
import { relationId } from "@/lib/relations";

export const takeBackWhenUnticked: CollectionAfterChangeHook<
  TrainingStepTick
> = async ({ doc, previousDoc, req }) => {
  const signedAt = previousDoc?.trainerTickedAt;

  if (!signedAt || doc.trainerTickedAt) {
    return doc;
  }

  // A skill awarded before this tick was earned without it, and stays
  await req.payload.delete({
    collection: "skill-awards",
    where: {
      user: { equals: relationId(doc.user) },
      skill: { equals: relationId(doc.skill) },
      source: { equals: "steps" },
      awardedAt: { greater_than_equal: signedAt },
    },
    depth: 0,
    req,
  });

  return doc;
};
