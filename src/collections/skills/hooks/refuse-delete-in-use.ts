import { APIError, type CollectionBeforeDeleteHook } from "payload";

// Awards and ticks can't lose their skill: the database refuses to empty those columns
export const refuseDeleteInUse: CollectionBeforeDeleteHook = async ({
  id,
  req,
}) => {
  const where = { skill: { equals: id } };
  const [awards, ticks] = await Promise.all([
    req.payload.count({ collection: "skill-awards", where, req }),
    req.payload.count({ collection: "training-step-ticks", where, req }),
  ]);

  if (awards.totalDocs > 0 || ticks.totalDocs > 0) {
    throw new APIError(
      "Volunteers have started or earned this skill. Untick Active instead of deleting it.",
      400,
      undefined,
      true,
    );
  }
};
