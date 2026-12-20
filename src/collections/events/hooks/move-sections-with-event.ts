import type { CollectionAfterChangeHook } from "payload";
import type { Event } from "@/payload-types";

const offsetOf = (from: string, to: string) =>
  new Date(to).getTime() - new Date(from).getTime();

const moveBy = (date: string, ms: number) =>
  new Date(new Date(date).getTime() + ms).toISOString();

// Only a moved event moves its shifts. A longer or shorter event keeps them.
export const moveSectionsWithEvent: CollectionAfterChangeHook<Event> = async ({
  doc,
  previousDoc,
  operation,
  req,
}) => {
  if (operation !== "update") {
    return doc;
  }

  const offset = offsetOf(previousDoc.start_date, doc.start_date);
  if (offset === 0 || offset !== offsetOf(previousDoc.end_date, doc.end_date)) {
    return doc;
  }

  const sections = await req.payload.find({
    collection: "sections",
    where: { event: { equals: doc.id } },
    depth: 0,
    pagination: false,
    select: { start_date: true, end_date: true },
    req,
  });

  for (const section of sections.docs) {
    if (!section.start_date || !section.end_date) {
      continue;
    }
    await req.payload.update({
      collection: "sections",
      id: section.id,
      data: {
        start_date: moveBy(section.start_date, offset),
        end_date: moveBy(section.end_date, offset),
      },
      depth: 0,
      req,
    });
  }

  return doc;
};
