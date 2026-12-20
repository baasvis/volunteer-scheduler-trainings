import type { TaskConfig } from "payload";
import { notionSettings } from "@/lib/notion";
import { syncTrainingsFromNotion } from "@/lib/trainings/sync";

export const syncTrainingsTask: TaskConfig<"sync-trainings"> = {
  slug: "sync-trainings",
  schedule: [
    {
      cron: "*/15 * * * *",
      queue: "default",
      hooks: {
        beforeSchedule: async (args) => {
          if (!notionSettings()) {
            return { shouldSchedule: false };
          }

          return args.defaultBeforeSchedule(args);
        },
      },
    },
  ],
  handler: async ({ req }) => ({
    output: await syncTrainingsFromNotion(req.payload, req),
  }),
};
