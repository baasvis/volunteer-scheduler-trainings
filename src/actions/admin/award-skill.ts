"use server";

import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { requireAdmin } from "@/lib/services/require-admin";

const schema = z.object({
  userId: z.number().int().positive(),
  skillId: z.number().int().positive(),
  eventId: z.number().int().positive().optional(),
});

export type AwardSkillRequest = z.infer<typeof schema>;

export type AwardSkillResponse =
  | { success: true }
  | {
      success: false;
      message: string;
      errors?: ReturnType<typeof z.flattenError<AwardSkillRequest>>;
    };

export async function awardSkill(
  request: AwardSkillRequest,
): Promise<AwardSkillResponse> {
  const admin = await requireAdmin();

  if (!admin) {
    return { success: false, message: "Only admins can do this" };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return {
      success: false,
      message: "Submitted data incorrect",
      errors: z.flattenError(parse.error),
    };
  }

  const data = parse.data;

  const payload = await getPayload({ config });

  try {
    await payload.create({
      collection: "skill-awards",
      data: {
        user: data.userId,
        skill: data.skillId,
        event: data.eventId,
        source: "coordinator",
        awardedAt: new Date().toISOString(),
        awardedBy: admin.id,
      },
    });
  } catch (err) {
    const existing = await payload.count({
      collection: "skill-awards",
      where: { user: { equals: data.userId }, skill: { equals: data.skillId } },
    });
    if (existing.totalDocs === 0) {
      logger.error({ err, ...data }, "Failed to award skill");
      return { success: false, message: "The skill could not be awarded" };
    }
  }

  return { success: true };
}
