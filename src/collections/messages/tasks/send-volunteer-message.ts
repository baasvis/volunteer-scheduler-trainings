import type { TaskSendVolunteerMessage } from "@payload-types";
import { pretty, render, toPlainText } from "@react-email/render";
import type { TaskConfig } from "payload";
import { VolunteerMessageEmail } from "@/email/templates/volunteer-message";
import { sendEmail } from "@/lib/email/send-email";
import { loadEngagement, loadOptedOut } from "@/lib/engagement/load";
import { resolveAudience } from "@/lib/engagement/messages";
import { fillPlaceholders, toParagraphs } from "@/lib/engagement/placeholders";
import { appUrls } from "@/lib/engagement/urls";
import { logger } from "@/lib/logger";
import { relationId } from "@/lib/relations";

const retries = 2;
const MAX_FAILURES_IN_A_ROW = 3;

export const sendVolunteerMessageTask: TaskConfig<"send-volunteer-message"> = {
  slug: "send-volunteer-message",
  inputSchema: [{ name: "messageId", type: "number", required: true }],
  retries,
  // Safe to retry: anyone with a sent delivery for this message is skipped
  handler: async ({ req: { payload }, input: { messageId } }) => {
    const message = await payload.findByID({
      collection: "messages",
      id: messageId,
      depth: 0,
      disableErrors: true,
    });
    if (message?.status !== "sending") {
      return { output: { sent: 0, failed: 0 } };
    }

    if (!process.env.SERVER_URL) {
      throw new Error("SERVER_URL is not set");
    }

    const data = await loadEngagement(payload);
    const recipients = resolveAudience(data, message.audience);
    const optedOut = await loadOptedOut(payload, "INVITATIONS");

    const previous = await payload.find({
      collection: "message-deliveries",
      where: { message: { equals: messageId } },
      depth: 0,
      pagination: false,
    });
    const previousByUser = new Map(
      previous.docs.map((delivery) => [relationId(delivery.user), delivery]),
    );

    let sent = 0;
    let failed = 0;
    let failedInARow = 0;

    const reachable = recipients.filter(
      ({ volunteer }) => !optedOut.has(volunteer.id),
    );

    for (const { volunteer } of reachable) {
      const before = previousByUser.get(volunteer.id);
      if (before?.status === "sent") {
        sent++;
        continue;
      }

      if (failedInARow === MAX_FAILURES_IN_A_ROW) {
        failed++;
        continue;
      }

      const values = { name: volunteer.preferredName };
      const subject = fillPlaceholders(message.subject, values);
      const html = await pretty(
        await render(
          VolunteerMessageEmail({
            heading: subject,
            paragraphs: toParagraphs(fillPlaceholders(message.body, values)),
            progressUrl: appUrls.progress(),
            accountUrl: appUrls.account(),
          }),
        ),
      );
      // Recorded before sending, so a retry never mails someone twice
      const delivery = {
        user: volunteer.id,
        kind: "message" as const,
        message: messageId,
        subject,
        status: "sent" as const,
        error: null,
        sentAt: new Date().toISOString(),
      };
      const { id: deliveryId } = before
        ? await payload.update({
            collection: "message-deliveries",
            id: before.id,
            data: delivery,
          })
        : await payload.create({
            collection: "message-deliveries",
            data: delivery,
          });

      try {
        await sendEmail({
          to: volunteer.email,
          subject,
          html,
          text: toPlainText(html),
        });
        sent++;
        failedInARow = 0;
      } catch (err) {
        failed++;
        failedInARow++;
        logger.error(
          { err, messageId, userId: volunteer.id },
          "Failed to send volunteer message",
        );
        await payload.update({
          collection: "message-deliveries",
          id: deliveryId,
          data: {
            status: "failed",
            error: err instanceof Error ? err.message : String(err),
          },
        });
      }
    }

    if (failed > 0) {
      throw new Error(
        `${failed} of ${sent + failed} volunteer messages could not be sent`,
      );
    }

    await payload.update({
      collection: "messages",
      id: messageId,
      data: {
        status: "sent",
        sentAt: new Date().toISOString(),
        recipientCount: sent,
      },
      context: { messageSystemUpdate: true },
    });

    logger.info({ messageId, sent }, "Volunteer message sent");
    return { output: { sent, failed } };
  },
  // Runs after every failed attempt; mirrors the last-attempt check in payload/src/queues/errors/handleTaskError.ts
  onFail: async ({ input, req: { payload }, taskStatus }) => {
    if (!taskStatus || taskStatus.totalTried < retries) {
      return;
    }

    const { messageId } = input as TaskSendVolunteerMessage["input"];

    try {
      const { totalDocs: sent } = await payload.count({
        collection: "message-deliveries",
        where: { message: { equals: messageId }, status: { equals: "sent" } },
      });

      logger.warn(
        { messageId, sent },
        "Volunteer message failed to send to everyone",
      );

      await payload.update({
        collection: "messages",
        where: { id: { equals: messageId }, status: { equals: "sending" } },
        data:
          sent > 0
            ? {
                status: "partly-sent",
                sentAt: new Date().toISOString(),
                recipientCount: sent,
              }
            : { status: "draft" },
        context: { messageSystemUpdate: true },
      });
    } catch (err) {
      logger.error(
        { err, messageId },
        "Failed to close a volunteer message that could not be sent",
      );
    }
  },
};
