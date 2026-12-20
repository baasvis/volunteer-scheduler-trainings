"use server";

import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { addPageComment, commentsOn, notionSettings } from "@/lib/notion";
import { COMMENT_MAX_LENGTH } from "@/lib/notion-limits";
import { getUser } from "@/lib/services/get-user";

const schema = z.object({
  skillId: z.number().int().positive(),
  text: z.string().trim().min(1).max(COMMENT_MAX_LENGTH),
});

const COOLDOWN_MS = 60_000;
const lastCommentAt = new Map<number, number>();

export type CommentOnTrainingRequest = z.infer<typeof schema>;

export type CommentOnTrainingResponse =
  | { success: true }
  | { success: false; message: string };

export async function commentOnTraining(
  request: CommentOnTrainingRequest,
): Promise<CommentOnTrainingResponse> {
  const { user } = await getUser();

  if (!user) {
    return { success: false, message: "Sign in first." };
  }

  if (!commentsOn()) {
    return { success: false, message: "Comments are switched off here." };
  }

  const parse = schema.safeParse(request);

  if (!parse.success) {
    return {
      success: false,
      message: `Write between 1 and ${COMMENT_MAX_LENGTH} characters.`,
    };
  }

  const settings = notionSettings();
  const payload = await getPayload({ config });
  const skill = await payload.findByID({
    collection: "skills",
    id: parse.data.skillId,
    depth: 0,
    disableErrors: true,
    select: { notionPageId: true },
  });

  if (!settings || !skill?.notionPageId) {
    return {
      success: false,
      message: "This training has no Notion page to send it to.",
    };
  }

  const now = Date.now();
  const last = lastCommentAt.get(user.id);

  if (last && now - last < COOLDOWN_MS) {
    return {
      success: false,
      message: "Please wait a minute before you send another comment.",
    };
  }

  lastCommentAt.set(user.id, now);

  try {
    await addPageComment(
      settings,
      skill.notionPageId,
      `${user.preferredName}: ${parse.data.text}`,
    );
  } catch (err) {
    logger.error(
      { err, skillId: parse.data.skillId },
      "Failed to send training comment to Notion",
    );
    lastCommentAt.delete(user.id);
    return {
      success: false,
      message: "It could not be sent. Please tell a staff member instead.",
    };
  }

  logger.info(
    { skillId: parse.data.skillId, userId: user.id },
    "Training comment sent to Notion",
  );
  return { success: true };
}
