import type { CollectionAfterChangeHook } from "payload";
import { queueNewTimeEmails } from "@/collections/signups/tasks/queue-new-time-emails";
import { relationId } from "@/lib/relations";
import type { Role } from "@/payload-types";

// A role moved to another shift takes that shift's times
export const emailNewRoleTime: CollectionAfterChangeHook<Role> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  const from = previousDoc?.section ? relationId(previousDoc.section) : null;
  const to = doc.section ? relationId(doc.section) : null;
  if (operation !== "update" || from === to) {
    return doc;
  }

  const before = from
    ? await req.payload.findByID({
        collection: "sections",
        id: from,
        depth: 0,
        disableErrors: true,
        select: { start_date: true, end_date: true },
        req,
      })
    : null;
  await queueNewTimeEmails(req, {
    roleId: doc.id,
    before: { start_date: before?.start_date, end_date: before?.end_date },
  });
  return doc;
};
