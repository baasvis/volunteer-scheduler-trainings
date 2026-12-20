import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_skills_length" AS ENUM('short', 'long');
  ALTER TYPE "public"."enum_payload_jobs_log_task_slug" ADD VALUE 'sync-trainings';
  ALTER TYPE "public"."enum_payload_jobs_task_slug" ADD VALUE 'sync-trainings';
  CREATE TABLE "skills_steps" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"title" varchar NOT NULL,
  	"body" jsonb
  );
  
  ALTER TABLE "skills" ADD COLUMN "length" "enum_skills_length";
  ALTER TABLE "skills" ADD COLUMN "notion_page_id" varchar;
  ALTER TABLE "skills" ADD COLUMN "notion_edited_at" timestamp(3) with time zone;
  ALTER TABLE "skills_steps" ADD CONSTRAINT "skills_steps_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_steps_order_idx" ON "skills_steps" USING btree ("_order");
  CREATE INDEX "skills_steps_parent_id_idx" ON "skills_steps" USING btree ("_parent_id");
  CREATE UNIQUE INDEX "skills_notion_page_id_idx" ON "skills" USING btree ("notion_page_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "skills_steps" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "skills_steps" CASCADE;
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DELETE FROM "payload_jobs_log" WHERE "task_slug" = 'sync-trainings';
  DROP TYPE "public"."enum_payload_jobs_log_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_log_task_slug" AS ENUM('inline', 'send-event-signup-confirmation-email', 'process-ended-shifts', 'send-volunteer-message', 'send-event-cancellation-email');
  ALTER TABLE "payload_jobs_log" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_log_task_slug" USING "task_slug"::"public"."enum_payload_jobs_log_task_slug";
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE text;
  DELETE FROM "payload_jobs" WHERE "task_slug" = 'sync-trainings';
  DROP TYPE "public"."enum_payload_jobs_task_slug";
  CREATE TYPE "public"."enum_payload_jobs_task_slug" AS ENUM('inline', 'send-event-signup-confirmation-email', 'process-ended-shifts', 'send-volunteer-message', 'send-event-cancellation-email');
  ALTER TABLE "payload_jobs" ALTER COLUMN "task_slug" SET DATA TYPE "public"."enum_payload_jobs_task_slug" USING "task_slug"::"public"."enum_payload_jobs_task_slug";
  DROP INDEX "skills_notion_page_id_idx";
  ALTER TABLE "skills" DROP COLUMN "length";
  ALTER TABLE "skills" DROP COLUMN "notion_page_id";
  ALTER TABLE "skills" DROP COLUMN "notion_edited_at";
  DROP TYPE "public"."enum_skills_length";`)
}
