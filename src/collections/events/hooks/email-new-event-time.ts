import type { CollectionAfterChangeHook } from "payload";
import { queueNewTimeEmails } from "@/collections/signups/tasks/queue-new-time-emails";
import type { Event } from "@/payload-types";

export const emailNewEventTime: CollectionAfterChangeHook<Event> = async ({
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
      eventId: doc.id,
      before: {
        start_date: previousDoc.start_date,
        end_date: previousDoc.end_date,
      },
    });
  }
  return doc;
};
