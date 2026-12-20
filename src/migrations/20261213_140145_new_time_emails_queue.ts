import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'queue-new-time-emails' BEFORE 'send-event-cancellation-email';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'queue-new-time-emails' BEFORE 'send-event-cancellation-email';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'queue-new-time-emails';
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'queue-new-time-emails';
  DELETE FROM "payload_jobs" WHERE "queue" = 'new-times' AND "completed_at" IS NULL;
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'send-event-signup-confirmation-email', 'send-event-cancellation-email', 'process-ended-shifts', 'send-volunteer-message', 'sync-trainings');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'send-event-signup-confirmation-email', 'send-event-cancellation-email', 'process-ended-shifts', 'send-volunteer-message', 'sync-trainings');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";`)
}
