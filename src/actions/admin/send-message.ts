"use server";

import config from "@payload-config";
import { getPayload } from "payload";
import { z } from "zod";
import { logger } from "@/lib/logger";
import { requireAdmin } from "@/lib/services/require-admin";

const schema = z.object({
  messageId: z.number().int().positive(),
});

export type SendMessageRequest = z.infer<typeof schema>;

export type SendMessageResponse =
  | { success: true }
  | {
      success: false;
      message: string;
      errors?: ReturnType<typeof z.flattenError<SendMessageRequest>>;
    };

export async function sendMessage(
  request: SendMessageRequest,
): Promise<SendMessageResponse> {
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

  const { messageId } = parse.data;

  const payload = await getPayload({ config });

  const message = await payload.findByID({
    collection: "messages",
    id: messageId,
    depth: 0,
    disableErrors: true,
  });

  if (!message) {
    return { success: false, message: "Message does not exist" };
  }

  if (message.status !== "draft" && message.status !== "partly-sent") {
    return { success: false, message: "This message has already been sent." };
  }

  try {
    await payload.update({
      collection: "messages",
      id: messageId,
      data: { status: "sending", sentBy: admin.id },
    });
  } catch (err) {
    logger.error({ err, messageId }, "Failed to queue volunteer message");
    return { success: false, message: "The message could not be queued" };
  }

  logger.info(
    { messageId, userId: admin.id },
    "Volunteer message queued for sending",
  );

  return { success: true };
}
