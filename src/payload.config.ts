import path from "node:path";
import process from "node:process";
import { fileURLToPath } from "node:url";
import { postgresAdapter } from "@payloadcms/db-postgres";
import { nodemailerAdapter } from "@payloadcms/email-nodemailer";
import { buildConfig, inMemoryKVAdapter } from "payload";
import sharp from "sharp";
import { hasRole } from "./collections/access";
import { Announcements } from "./collections/announcements";
import { EventTemplates } from "./collections/event-templates";
import { Events } from "./collections/events";
import { sendCancellationEmailTask } from "./collections/events/tasks/send-event-cancellation-email";
import { Locations } from "./collections/locations";
import { MessageDeliveries } from "./collections/message-deliveries";
import { Messages } from "./collections/messages";
import { sendVolunteerMessageTask } from "./collections/messages/tasks/send-volunteer-message";
import { RegularCardViews } from "./collections/regular-card-views";
import { Roles } from "./collections/roles";
import { Sections } from "./collections/sections";
import { Signups } from "./collections/signups";
import { processEndedShiftsTask } from "./collections/signups/tasks/process-ended-shifts";
import { queueNewTimeEmailsTask } from "./collections/signups/tasks/queue-new-time-emails";
import { sendConfirmationEmailTask } from "./collections/signups/tasks/send-confirmation-email";
import { SkillAwards } from "./collections/skill-awards";
import { Skills } from "./collections/skills";
import { syncTrainingsTask } from "./collections/skills/tasks/sync-trainings";
import { Tags } from "./collections/tags";
import { TrainingStepTicks } from "./collections/training-step-ticks";
import { UserNotificationPreferences } from "./collections/user-notification-preferences";
import { Users } from "./collections/users";
import { WebcalTokens } from "./collections/webcal-tokens";
import { editor } from "./editor.config";
import { VolunteerSettings } from "./globals/volunteer-settings";
import { logger } from "./lib/logger";
import { migrations } from "./migrations";

const filename = fileURLToPath(import.meta.url);
const dirname = path.dirname(filename);

/**
 * This function is a workaround for Coolify Preview Deployments.
 *
 * Coolify predefined environment variables do not include a PR identifier, only
 * `COOLIFY_BRANCH` which looks like this: `COOLIFY_BRANCH=pull/56/head` and
 * cannot be directly used with PostgreSQL because database names must not
 * contain `/`.
 *
 * This function extracts the PR number from `COOLIFY_BRANCH` and appends it to
 * the connection string IF the deployment is not on the `main` branch.
 *
 * https://coolify.io/docs/applications/#preview-deployments
 * https://coolify.io/docs/knowledge-base/environment-variables/
 */
const getConnectionString = () => {
  if (!process.env.DATABASE_URI) {
    return "";
  }

  if (!process.env.COOLIFY_BRANCH) {
    logger.debug("Database connection string: no modifications");
    return process.env.DATABASE_URI;
  }

  if (process.env.COOLIFY_BRANCH === "main") {
    logger.debug("Database connection string: no modifications");
    return process.env.DATABASE_URI;
  }

  logger.debug(
    { branch: process.env.COOLIFY_BRANCH },
    "Database connection string: using COOLIFY_BRANCH",
  );

  const prNumber = process.env.COOLIFY_BRANCH.match(/\/(\d+)\//)?.[1];
  return `${process.env.DATABASE_URI}-pr-${prNumber}`;
};

export default buildConfig({
  admin: {
    user: Users.slug,
    importMap: {
      baseDir: path.resolve(dirname),
    },
    dateFormat: "dd/MM/yyyy HH:mm",
    timezones: {
      defaultTimezone: "Europe/Amsterdam",
      supportedTimezones: [
        {
          label: "Europe/Amsterdam",
          value: "Europe/Amsterdam",
        },
      ],
    },
    components: {
      beforeNavLinks: ["@/components/admin/back-to-schedule#BackToSchedule"],
      afterNavLinks: ["@/components/admin/insights-nav-link#InsightsNavLink"],
      beforeDashboard: ["@/components/dashboard-header#DashboardHeader"],

      views: {
        calendar: {
          Component: "/views/calendar-view#CalendarView",
          path: "/calendar/:collectionSlug",
        },
        insights: {
          Component: "/views/insights-view#InsightsView",
          path: "/insights",
        },
      },
    },
  },

  routes: {
    api: "/payload-api",
  },

  serverURL: process.env.SERVER_URL,
  cors: [process.env.SERVER_URL ?? ""].filter(Boolean),
  csrf: [process.env.SERVER_URL ?? ""].filter(Boolean),
  graphQL: { disable: true },

  collections: [
    Announcements,
    WebcalTokens,
    EventTemplates,
    Events,
    Locations,
    MessageDeliveries,
    Messages,
    RegularCardViews,
    Roles,
    Sections,
    Signups,
    SkillAwards,
    Skills,
    Tags,
    TrainingStepTicks,
    UserNotificationPreferences,
    Users,
  ],
  globals: [VolunteerSettings],
  jobs: {
    access: {
      run: hasRole("admin", "editor"),
      queue: hasRole("admin", "editor"),
      cancel: hasRole("admin", "editor"),
    },
    jobsCollectionOverrides: ({ defaultJobsCollection }) => ({
      ...defaultJobsCollection,
      access: {
        ...defaultJobsCollection.access,
        read: hasRole("admin"),
        delete: hasRole("admin"),
        create: () => false,
        update: () => false,
      },
    }),
    tasks: [
      sendConfirmationEmailTask,
      queueNewTimeEmailsTask,
      sendCancellationEmailTask,
      processEndedShiftsTask,
      sendVolunteerMessageTask,
      syncTrainingsTask,
    ],
    autoRun: [
      {
        cron: "*/5 * * * *", // every 5 minutes
        limit: 50,
      },
      // Its own queue, so a large mailing does not hold up signup confirmations
      {
        cron: "*/5 * * * *",
        limit: 1,
        queue: "messages",
      },
      // Its own queue, so moving a big event does not hold up signup confirmations
      {
        cron: "*/5 * * * *",
        limit: 50,
        queue: "new-times",
      },
    ],
  },

  onInit: async (payload) => {
    if (process.env.PREVIEW_SEED_DEMO !== "true") {
      return;
    }

    try {
      const { seedDemoData } = await import("./lib/preview/seed-demo");
      await seedDemoData(payload);
    } catch (err) {
      logger.error({ err }, "Preview: demo data could not be seeded");
    }
  },

  editor,
  secret: process.env.PAYLOAD_SECRET ?? "",
  typescript: {
    outputFile: path.resolve(dirname, "payload-types.ts"),
  },
  db: postgresAdapter({
    pool: {
      connectionString: getConnectionString(),
    },
    prodMigrations: migrations,
    push: process.env.NODE_ENV !== "production",
  }),
  kv: inMemoryKVAdapter(),
  email: nodemailerAdapter(
    process.env.SMTP_HOST
      ? {
          defaultFromAddress: process.env.EMAIL_FROM_ADDRESS || "",
          defaultFromName: process.env.EMAIL_FROM_NAME || "",
          transportOptions: {
            host: process.env.SMTP_HOST || "localhost",
            auth: {
              user: process.env.SMTP_USER || undefined,
              pass: process.env.SMTP_PASS || undefined,
            },
            port: process.env.SMTP_PORT
              ? parseInt(process.env.SMTP_PORT, 10)
              : 1025,
          },
        }
      : undefined,
  ),
  sharp,
  plugins: [],
});
