"use server";

import config from "@payload-config";
import { revalidatePath } from "next/cache";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getUser } from "@/lib/services/get-user";

const schema = z.object({
  skillId: z.number().int().positive(),
  learnerId: z.number().int().positive(),
});

export type UndoSignOffRequest = z.infer<typeof schema>;

export type UndoSignOffResponse =
  | { success: true }
  | { success: false; message: string };

export async function undoSignOff(
  request: UndoSignOffRequest,
): Promise<UndoSignOffResponse> {
  const { user } = await getUser();

  if (!user) {
    return { success: false, message: "User must be signed in" };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return { success: false, message: "Submitted data incorrect" };
  }

  const { skillId, learnerId } = parse.data;
  const payload = await getPayload({ config });

  const { docs: ticks } = await payload.find({
    collection: "training-step-ticks",
    where: {
      user: { equals: learnerId },
      skill: { equals: skillId },
      trainer: { equals: user.id },
    },
    pagination: false,
    depth: 0,
    select: {},
  });

  if (ticks.length === 0) {
    return { success: false, message: "Nothing here was signed off by you" };
  }

  try {
    // One at a time, so a failed tick is found again; the ticks' hook takes the skill back
    for (const tick of ticks) {
      await payload.update({
        collection: "training-step-ticks",
        id: tick.id,
        data: { trainer: null, trainerTickedAt: null },
        depth: 0,
      });
    }
  } catch (err) {
    logger.error(
      { err, skillId, learnerId, trainerId: user.id },
      "Failed to undo training sign-off",
    );
    return { success: false, message: "The sign-off could not be undone" };
  }

  logger.info(
    { skillId, learnerId, trainerId: user.id },
    "Training sign-off undone by its trainer",
  );

  revalidatePath(`/skills/${skillId}`);
  revalidatePath("/account/progress");

  return { success: true };
}
