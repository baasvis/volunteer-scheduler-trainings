import type { TaskConfig } from "payload";
import { processEndedShifts } from "@/lib/engagement/after-shift";

export const processEndedShiftsTask: TaskConfig<"process-ended-shifts"> = {
  slug: "process-ended-shifts",
  schedule: [{ cron: "*/5 * * * *", queue: "default" }],
  handler: async ({ req }) => ({
    output: await processEndedShifts(req),
  }),
};
