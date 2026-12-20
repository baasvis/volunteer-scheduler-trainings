import type { PayloadRequest, TaskConfig, Where } from "payload";
import { loadSections } from "@/lib/engagement/load";
import { logger } from "@/lib/logger";
import { isoInterval, shiftTimes } from "@/lib/mappers/calendar";
import { relationId } from "@/lib/relations";
import type { TaskQueueNewTimeEmails } from "@/payload-types";

type Input = TaskQueueNewTimeEmails["input"];

const PAGE_SIZE = 100;

const signupsFor = (input: Input): Where => {
  if (input.eventId) {
    return {
      event: { equals: input.eventId },
      or: [
        { "role.section": { exists: false } },
        { "role.section.start_date": { exists: false } },
      ],
    };
  }
  if (input.sectionId) return { "role.section": { equals: input.sectionId } };
  if (input.roleId) return { role: { equals: input.roleId } };
  return { role: { in: input.roleIds ?? [] } };
};

const waiting: Where = {
  processing: { equals: false },
  completedAt: { exists: false },
  hasError: { not_equals: true },
};

// A job still waiting holds the times from before, so a second save adds nothing
export const queueNewTimeEmails = async (req: PayloadRequest, input: Input) => {
  const key = (["eventId", "sectionId", "roleId"] as const).find(
    (name) => input[name],
  );
  if (key) {
    const { totalDocs } = await req.payload.count({
      collection: "payload-jobs",
      where: {
        ...waiting,
        taskSlug: { equals: "queue-new-time-emails" },
        [`input.${key}`]: { equals: input[key] },
      },
      req,
    });
    if (totalDocs > 0) return;
  }

  await req.payload.jobs.queue({
    task: "queue-new-time-emails",
    queue: "new-times",
    input,
    req,
  });
};

export const queueNewTimeEmailsTask: TaskConfig<"queue-new-time-emails"> = {
  slug: "queue-new-time-emails",
  inputSchema: [
    // Only roles without their own shift times follow the event
    { name: "eventId", type: "number" },
    { name: "sectionId", type: "number" },
    { name: "roleId", type: "number" },
    // The roles of a deleted shift
    { name: "roleIds", type: "number", hasMany: true },
    // A shift's own times may be empty: then the event's times applied
    {
      name: "before",
      type: "group",
      fields: [
        { name: "start_date", type: "date" },
        { name: "end_date", type: "date" },
      ],
    },
  ],

  handler: async ({ input, req }) => {
    const now = new Date();
    let queued = 0;

    for (let page = 1; ; page++) {
      const signups = await req.payload.find({
        collection: "signups",
        where: signupsFor(input),
        select: { event: true, role: true },
        populate: {
          events: { start_date: true, end_date: true },
          roles: { section: true },
        },
        depth: 1,
        limit: PAGE_SIZE,
        page,
        sort: "id",
        req,
      });
      const sectionById = await loadSections(req.payload, signups.docs, req);

      for (const signup of signups.docs) {
        const { event, role } = signup;
        if (typeof event !== "object" || !event) continue;

        const section =
          typeof role === "object" && role.section
            ? sectionById.get(relationId(role.section))
            : undefined;
        const after = shiftTimes(event, section);
        const previous = shiftTimes(event, input.before);
        const newTime = isoInterval(after.start_date, after.end_date);

        if (
          new Date(after.end_date) < now ||
          new Date(previous.end_date) < now ||
          newTime === isoInterval(previous.start_date, previous.end_date)
        ) {
          continue;
        }

        await req.payload.jobs.queue({
          task: "send-event-signup-confirmation-email",
          queue: "new-times",
          input: { signupId: signup.id, newTime },
          req,
        });
        queued++;
      }

      if (!signups.hasNextPage) break;
    }

    logger.info({ ...input, queued }, "Queued new time emails");
    return { output: {} };
  },
};
