import type { Signup } from "@payload-types";
import type { CollectionAfterChangeHook } from "payload";
import { syncTrainingAwards } from "@/lib/engagement/after-shift";
import { loadShifts } from "@/lib/engagement/load";

export const syncTrainingAwardsOnAttendance: CollectionAfterChangeHook<
  Signup
> = async ({ doc, operation, previousDoc, req }) => {
  // Undefined, not cleared, when a volunteer saved: they cannot read attendance.
  if (
    operation !== "update" ||
    doc.attendance === undefined ||
    doc.attendance === previousDoc.attendance
  ) {
    return doc;
  }

  const [shift] = await loadShifts(req.payload, { signupId: doc.id }, req);

  if (shift) {
    await syncTrainingAwards(
      req.payload,
      { ...shift, attendance: doc.attendance },
      new Date(),
      req,
    );
  }

  return doc;
};
