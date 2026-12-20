"use server";

import config from "@payload-config";
import { revalidatePath } from "next/cache";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { relationId } from "@/lib/relations";
import { getUser } from "@/lib/services/get-user";
import { canTrain } from "@/lib/trainings/can-train";
import { isTrainingStep } from "@/lib/trainings/steps";

const tickFields = {
  skillId: z.number().int().positive(),
  step: z.string().trim().min(1).max(200),
  ticked: z.boolean(),
};

const schema = z.discriminatedUnion("by", [
  z.object({ ...tickFields, by: z.literal("learner") }),
  z.object({
    ...tickFields,
    by: z.literal("trainer"),
    learnerId: z.number().int().positive(),
  }),
]);

export type TickTrainingStepRequest = z.infer<typeof schema>;

export type TickTrainingStepResponse =
  | { success: true }
  | {
      success: false;
      message: string;
      errors?: ReturnType<typeof z.flattenError<TickTrainingStepRequest>>;
    };

export async function tickTrainingStep(
  request: TickTrainingStepRequest,
): Promise<TickTrainingStepResponse> {
  const { user } = await getUser();

  if (!user) {
    return { success: false, message: "User must be signed in" };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return {
      success: false,
      message: "Submitted data incorrect",
      errors: z.flattenError(parse.error),
    };
  }

  const { skillId, step, by, ticked } = parse.data;
  const learnerId = by === "learner" ? user.id : parse.data.learnerId;

  if (by === "trainer" && learnerId === user.id) {
    return {
      success: false,
      message: "Someone else has to sign off your training",
    };
  }

  const payload = await getPayload({ config });

  if (by === "trainer" && !(await canTrain(payload, user, skillId))) {
    return {
      success: false,
      message: "Only trainers can sign off this training",
    };
  }

  if (by === "trainer") {
    const started = await payload.count({
      collection: "training-step-ticks",
      where: { user: { equals: learnerId }, skill: { equals: skillId } },
    });
    if (started.totalDocs === 0) {
      return {
        success: false,
        message: "This learner has not started the training",
      };
    }
  }

  const skill = await payload.findByID({
    collection: "skills",
    id: skillId,
    depth: 0,
    disableErrors: true,
    select: { steps: { title: true } },
  });

  const isStep = (skill?.steps ?? []).some(
    (section) => section.title === step && isTrainingStep(section.title),
  );

  if (!isStep) {
    return { success: false, message: "This step is not part of the training" };
  }

  const tickedAt = ticked ? new Date().toISOString() : null;
  const data =
    by === "learner"
      ? { learnerTickedAt: tickedAt }
      : { trainer: ticked ? user.id : null, trainerTickedAt: tickedAt };

  const findTick = async () => {
    const { docs } = await payload.find({
      collection: "training-step-ticks",
      where: {
        user: { equals: learnerId },
        skill: { equals: skillId },
        step: { equals: step },
      },
      limit: 1,
      depth: 0,
    });
    return docs.at(0);
  };

  let tick = await findTick();

  const signedBy = tick?.trainer ? relationId(tick.trainer) : null;

  if (
    by === "trainer" &&
    signedBy &&
    signedBy !== user.id &&
    user.roles !== "admin"
  ) {
    return {
      success: false,
      message: "Another trainer signed off this step",
    };
  }

  if (!tick) {
    try {
      await payload.create({
        collection: "training-step-ticks",
        data: { user: learnerId, skill: skillId, step, ...data },
        depth: 0,
      });
    } catch (err) {
      // A double tap: the other request created the tick first
      tick = await findTick();
      if (!tick) {
        logger.error(
          { err, skillId, step, learnerId },
          "Failed to save training tick",
        );
        return { success: false, message: "The tick could not be saved" };
      }
    }
  }

  if (tick) {
    try {
      await payload.update({
        collection: "training-step-ticks",
        id: tick.id,
        data,
        depth: 0,
      });
    } catch (err) {
      logger.error(
        { err, skillId, step, learnerId },
        "Failed to save training tick",
      );
      return { success: false, message: "The tick could not be saved" };
    }
  }

  revalidatePath(`/skills/${skillId}`);
  revalidatePath("/account/progress");

  return { success: true };
}
