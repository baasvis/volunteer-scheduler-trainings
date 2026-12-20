import config from "@payload-config";
import { subHours } from "date-fns";
import { getPayload } from "payload";

const CARD_VIEW_THROTTLE_HOURS = 4;

export const logCardView = async (userId: number, now = new Date()) => {
  const payload = await getPayload({ config });
  const since = subHours(now, CARD_VIEW_THROTTLE_HOURS).toISOString();
  const { totalDocs } = await payload.count({
    collection: "regular-card-views",
    where: {
      user: { equals: userId },
      viewedAt: { greater_than_equal: since },
    },
  });
  if (totalDocs > 0) return;

  await payload.create({
    collection: "regular-card-views",
    data: { user: userId, viewedAt: now.toISOString() },
  });
};

export const countCardViews = async (since: Date) => {
  const payload = await getPayload({ config });
  const { docs } = await payload.find({
    collection: "regular-card-views",
    where: { viewedAt: { greater_than_equal: since.toISOString() } },
    select: { user: true },
    depth: 0,
    pagination: false,
  });

  return {
    views: docs.length,
    volunteers: new Set(docs.map((view) => view.user)).size,
  };
};
