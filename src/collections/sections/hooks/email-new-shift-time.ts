import type {
  CollectionAfterChangeHook,
  CollectionBeforeDeleteHook,
} from "payload";
import { queueNewTimeEmails } from "@/collections/signups/tasks/queue-new-time-emails";
import type { Section } from "@/payload-types";

export const emailNewShiftTime: CollectionAfterChangeHook<Section> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (
    operation === "update" &&
    (doc.start_date !== previousDoc.start_date ||
      doc.end_date !== previousDoc.end_date)
  ) {
    await queueNewTimeEmails(req, {
      sectionId: doc.id,
      before: {
        start_date: previousDoc.start_date,
        end_date: previousDoc.end_date,
      },
    });
  }
  return doc;
};

// Without the shift, its roles go back to the event's times
export const emailEventTimeForDeletedShift: CollectionBeforeDeleteHook =
  async ({ id, req }) => {
    if (req.context.deletingEvent) return;

    const section = await req.payload.findByID({
      collection: "sections",
      id,
      depth: 0,
      disableErrors: true,
      select: { start_date: true, end_date: true },
      req,
    });
    if (!section?.start_date) return;

    const roles = await req.payload.find({
      collection: "roles",
      where: { section: { equals: id } },
      depth: 0,
      pagination: false,
      select: { section: true },
      req,
    });
    if (roles.docs.length === 0) return;

    await queueNewTimeEmails(req, {
      roleIds: roles.docs.map((role) => role.id),
      before: { start_date: section.start_date, end_date: section.end_date },
    });
  };
