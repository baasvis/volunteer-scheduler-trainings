import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_messages_status" ADD VALUE 'partly-sent' BEFORE 'sent';
  ALTER TABLE "volunteer_settings" ALTER COLUMN "after_shift_body" SET DEFAULT 'Hi {name},
  
  Thank you for volunteering at {event}. Every shift keeps us going, and we are really glad you were there.
  
  Hope to see you again soon!';`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "messages" ALTER COLUMN "status" SET DATA TYPE text;
  UPDATE "messages" SET "status" = 'sent' WHERE "status" = 'partly-sent';
  ALTER TABLE "messages" ALTER COLUMN "status" SET DEFAULT 'draft'::text;
  DROP TYPE "public"."enum_messages_status";
  CREATE TYPE "public"."enum_messages_status" AS ENUM('draft', 'sending', 'sent');
  ALTER TABLE "messages" ALTER COLUMN "status" SET DEFAULT 'draft'::"public"."enum_messages_status";
  ALTER TABLE "messages" ALTER COLUMN "status" SET DATA TYPE "public"."enum_messages_status" USING "status"::"public"."enum_messages_status";
  ALTER TABLE "volunteer_settings" ALTER COLUMN "after_shift_body" SET DEFAULT 'Hi {name},
  
  Thank you for volunteering at {event}. Every shift keeps De Sering going, and we are really glad you were there.
  
  Hope to see you again soon!';`)
}
