import config from "@payload-config";
import { getPayload } from "payload";
import { csvResponse, volunteersCsv } from "@/lib/engagement/export";
import { loadEngagement } from "@/lib/engagement/load";
import { formatDay } from "@/lib/engagement/shifts";
import { logger } from "@/lib/logger";
import { getUser } from "@/lib/services/get-user";
import { route } from "@/utils/http";

export const GET = route("/api/admin/volunteers", async () => {
  const { user } = await getUser();

  if (!user) {
    return Response.json({ error: "Unauthorized" }, { status: 401 });
  }

  if (user?.roles !== "admin") {
    return Response.json({ error: "Forbidden" }, { status: 403 });
  }

  const data = await loadEngagement(await getPayload({ config }));
  logger.info(
    { userId: user.id, rows: data.records.length },
    "Volunteer export downloaded",
  );
  const date = formatDay(data.now, "yyyy-MM-dd");
  return csvResponse(volunteersCsv(data), `volunteers-${date}.csv`);
});
