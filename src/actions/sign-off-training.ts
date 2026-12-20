"use server";

import config from "@payload-config";
import { revalidatePath } from "next/cache";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { getUser } from "@/lib/services/get-user";
import { canTrain, trainerSkillId } from "@/lib/trainings/can-train";
import { isTickedByBoth, isTrainingStep } from "@/lib/trainings/steps";

const schema = z.object({
  skillId: z.number().int().positive(),
  trainerId: z.number().int().positive(),
  step: z.string().trim().min(1).max(200).optional(),
});

export type SignOffTrainingRequest = z.infer<typeof schema>;

export type SignOffTrainingResponse =
  | { success: true }
  | { success: false; message: string };

// On the learner's phone, trusted: the named trainer can undo it
export async function signOffTraining(
  request: SignOffTrainingRequest,
): Promise<SignOffTrainingResponse> {
  const { user } = await getUser();

  if (!user) {
    return { success: false, message: "User must be signed in" };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return { success: false, message: "Submitted data incorrect" };
  }

  const { skillId, trainerId, step } = parse.data;

  if (trainerId === user.id) {
    return {
      success: false,
      message: "Someone else has to sign off your training",
    };
  }

  const payload = await getPayload({ config });

  if ((await trainerSkillId(payload)) === skillId) {
    return {
      success: false,
      message: "A trainer signs off this training from their own account",
    };
  }

  const [trainer, skill] = await Promise.all([
    payload.findByID({
      collection: "users",
      id: trainerId,
      depth: 0,
      disableErrors: true,
    }),
    payload.findByID({
      collection: "skills",
      id: skillId,
      depth: 0,
      disableErrors: true,
      select: { steps: { title: true } },
    }),
  ]);

  if (!trainer || !(await canTrain(payload, trainer, skillId))) {
    return {
      success: false,
      message: "Only trainers can sign off this training",
    };
  }

  const steps = (skill?.steps ?? [])
    .map((section) => section.title)
    .filter(isTrainingStep)
    .filter((title) => step === undefined || title === step);

  if (steps.length === 0) {
    return { success: false, message: "This step is not part of the training" };
  }

  const { docs: ticks } = await payload.find({
    collection: "training-step-ticks",
    where: { user: { equals: user.id }, skill: { equals: skillId } },
    pagination: false,
    depth: 0,
  });
  const now = new Date().toISOString();

  try {
    // One at a time, so the last tick finds the others and awards the skill
    for (const title of steps) {
      const tick = ticks.find((candidate) => candidate.step === title);
      if (tick && isTickedByBoth(tick)) continue;

      const learnerTickedAt = tick?.learnerTickedAt ?? now;
      // A step another trainer signed off stays theirs
      const data = tick?.trainerTickedAt
        ? { learnerTickedAt }
        : { learnerTickedAt, trainer: trainerId, trainerTickedAt: now };

      if (tick) {
        await payload.update({
          collection: "training-step-ticks",
          id: tick.id,
          data,
          depth: 0,
        });
      } else {
        await payload.create({
          collection: "training-step-ticks",
          data: { user: user.id, skill: skillId, step: title, ...data },
          depth: 0,
        });
      }
    }
  } catch (err) {
    logger.error(
      { err, skillId, trainerId, learnerId: user.id },
      "Failed to save training sign-off",
    );
    return { success: false, message: "The sign-off could not be saved" };
  }

  revalidatePath(`/skills/${skillId}`);
  revalidatePath("/account/progress");

  return { success: true };
}
