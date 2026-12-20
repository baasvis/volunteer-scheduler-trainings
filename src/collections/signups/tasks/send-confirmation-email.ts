import { pretty, render, toPlainText } from "@react-email/render";
import type { Job, Payload, TaskConfig } from "payload";
import { notificationChannels } from "@/constants/notification-channels";
import { notificationTypes } from "@/constants/notification-types";
import { SignupConfirmation } from "@/email/templates/signup-confirmation";
import { buildSignupIcalEventData } from "@/lib/email/build-signup-ical-event-data";
import { createIcalEvent } from "@/lib/email/create-ical-event";
import { sendEmail } from "@/lib/email/send-email";
import { logger } from "@/lib/logger";
import { formatEventWhen, isoInterval } from "@/lib/mappers/calendar";
import { relationId } from "@/lib/relations";
import type { TaskSendEventSignupConfirmationEmail } from "@/payload-types";

const sameEmailQueuedFirst = async (
  payload: Payload,
  job: Pick<Job, "id" | "createdAt">,
  input: TaskSendEventSignupConfirmationEmail["input"],
) => {
  const { totalDocs } = await payload.count({
    collection: "payload-jobs",
    where: {
      taskSlug: { equals: "send-event-signup-confirmation-email" },
      "input.signupId": { equals: input.signupId },
      "input.newTime": { equals: input.newTime },
      id: { less_than: job.id },
      hasError: { not_equals: true },
      or: [
        { completedAt: { exists: false } },
        { completedAt: { greater_than_equal: job.createdAt } },
      ],
    },
  });
  return totalDocs > 0;
};

export const sendConfirmationEmailTask: TaskConfig<"send-event-signup-confirmation-email"> =
  {
    slug: "send-event-signup-confirmation-email",
    inputSchema: [
      {
        name: "signupId",
        type: "number",
        required: true,
      },
      {
        name: "newTime",
        type: "text",
      },
    ],

    handler: async ({ req: { payload }, input, job }) => {
      logger.info(
        { signupId: input.signupId },
        "Sending signup confirmation email",
      );

      const signup = await payload.findByID({
        collection: "signups",
        id: input.signupId,
        depth: 2,
        disableErrors: true,
      });

      if (!signup) {
        logger.error(
          { signupId: input.signupId },
          "Signup not found, cannot send confirmation email",
        );
        return { output: "skipped" };
      }

      if (
        typeof signup.user !== "object" ||
        typeof signup.role !== "object" ||
        typeof signup.event !== "object"
      ) {
        logger.error(
          { signupId: input.signupId },
          "Signup is missing related user, role, or event data, cannot send confirmation email",
        );
        return { output: "skipped" };
      }

      const eventSignupEmailPreference = await payload.count({
        collection: "user-notification-preferences",
        where: {
          user: { equals: signup.user.id },
          type: { equals: notificationTypes.EVENT_SIGNUP.key },
          channel: { equals: notificationChannels.EMAIL },
          preference: { equals: false },
        },
      });

      if (!signup.event || eventSignupEmailPreference.totalDocs === 1) {
        logger.info(
          {
            signupId: input.signupId,
            hasEvent: !!signup.event,
            optedOut: eventSignupEmailPreference.totalDocs === 1,
          },
          "Skipping signup confirmation email",
        );
        return { output: "skipped" };
      }

      const name = signup.user.preferredName
        ? signup.user.preferredName
        : "Volunteer";

      // roles.section has maxDepth 0, so depth 2 leaves it an id
      const section = signup.role.section
        ? await payload.findByID({
            collection: "sections",
            id: relationId(signup.role.section),
            depth: 0,
            disableErrors: true,
            select: { start_date: true, end_date: true },
          })
        : null;

      const icalData = await buildSignupIcalEventData(
        signup.event,
        signup.role,
        section,
      );

      if (
        input.newTime &&
        input.newTime !== isoInterval(icalData.start, icalData.end)
      ) {
        logger.info(
          { signupId: input.signupId },
          "Shift time changed again since, skipping its new time email",
        );
        return { output: "skipped" };
      }

      // Two changes can queue the same email, and their jobs can run side by side
      if (input.newTime && (await sameEmailQueuedFirst(payload, job, input))) {
        logger.info(
          { signupId: input.signupId },
          "Same new time email already queued, skipping",
        );
        return { output: "skipped" };
      }

      const formattedDate = formatEventWhen({
        start_date: icalData.start,
        end_date: icalData.end,
      });

      const htmlEmail = await pretty(
        await render(
          SignupConfirmation({
            name,
            eventSummary: icalData.summary,
            role: icalData.roleTitle,
            description: icalData.description,
            date: formattedDate,
            location: icalData.location,
            newTime: Boolean(input.newTime),
          }),
        ),
      );
      const plainEmail = toPlainText(htmlEmail);

      // Calendars only replace an invite that carries a higher sequence
      const invitation = createIcalEvent({
        ...icalData,
        sequence: Math.floor(Date.now() / 60_000),
      }).toString();

      try {
        await sendEmail({
          to: signup.user.email,
          subject: `${icalData.summary} — ${input.newTime ? "New Time" : "Signup Confirmation"}`,
          text: plainEmail,
          html: htmlEmail,
          attachments: [
            {
              content: invitation,
              contentType: "text/calendar",
            },
          ],
        });

        logger.info(
          { signupId: input.signupId, userId: signup.user.id },
          "Signup confirmation email sent",
        );

        return { output: "sent" };
      } catch (error) {
        logger.error(
          { error, signupId: input.signupId, userId: signup.user.id },
          "Failed to send signup confirmation email",
        );
        throw error;
      }
    },
  };
