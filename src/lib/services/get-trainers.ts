import config from "@payload-config";
import { getPayload } from "payload";
import { relationId } from "@/lib/relations";
import { skillsToTrain } from "@/lib/trainings/can-train";

export type Trainer = { id: number; name: string };

export const getTrainers = async (
  skillId: number,
  learnerId: number,
): Promise<Trainer[]> => {
  const payload = await getPayload({ config });
  const needed = await skillsToTrain(payload, skillId);

  // The trainer skill is signed off from the trainer's own account only
  if (needed?.length === 1) {
    return [];
  }

  const awards = needed
    ? await payload.find({
        collection: "skill-awards",
        where: { skill: { in: needed }, user: { not_equals: learnerId } },
        pagination: false,
        depth: 0,
        select: { user: true },
      })
    : { docs: [] };

  const held = new Map<number, number>();
  for (const award of awards.docs) {
    const user = relationId(award.user);
    held.set(user, (held.get(user) ?? 0) + 1);
  }
  const qualified = [...held]
    .filter(([, count]) => count === needed?.length)
    .map(([user]) => user);

  const { docs: trainers } = await payload.find({
    collection: "users",
    where: {
      and: [
        { id: { not_equals: learnerId } },
        {
          or: [{ roles: { equals: "admin" } }, { id: { in: qualified } }],
        },
      ],
    },
    sort: "preferredName",
    pagination: false,
    depth: 0,
    select: { preferredName: true },
  });

  return trainers.map(({ id, preferredName }) => ({ id, name: preferredName }));
};
