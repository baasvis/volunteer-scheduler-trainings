import config from "@payload-config";
import { getPayload } from "payload";
import { DAY_MS } from "@/lib/engagement/shifts";

type SignOff = {
  learner: { id: number; name: string };
  skill: { id: number; title: string };
  at: string;
};

const DAYS = 30;
const MAX_ROWS = 20;

// One row per learner and training, for the trainer to check
export const getSignOffsBy = async (trainerId: number) => {
  const payload = await getPayload({ config });
  const since = new Date(Date.now() - DAYS * DAY_MS).toISOString();

  const ticks = await payload.find({
    collection: "training-step-ticks",
    where: {
      trainer: { equals: trainerId },
      trainerTickedAt: { greater_than: since },
    },
    sort: "-trainerTickedAt",
    limit: 200,
    depth: 1,
    select: { user: true, skill: true, trainerTickedAt: true },
    populate: { users: { preferredName: true }, skills: { title: true } },
  });

  const rows = new Map<string, SignOff>();
  for (const { user, skill, trainerTickedAt } of ticks.docs) {
    if (typeof user !== "object" || typeof skill !== "object") continue;
    if (!trainerTickedAt || rows.has(`${user.id}-${skill.id}`)) continue;

    rows.set(`${user.id}-${skill.id}`, {
      learner: { id: user.id, name: user.preferredName },
      skill: { id: skill.id, title: skill.title },
      at: trainerTickedAt,
    });
  }

  return {
    rows: [...rows.values()].slice(0, MAX_ROWS),
    more: ticks.hasNextPage || rows.size > MAX_ROWS,
  };
};
