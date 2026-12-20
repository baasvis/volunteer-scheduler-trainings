import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_skills_training_type" AS ENUM('on-shift', 'practical', 'sit-down');
  ALTER TABLE "skills" ADD COLUMN "goal" varchar;
  ALTER TABLE "skills" ADD COLUMN "training_type" "enum_skills_training_type";
  UPDATE "skills" SET "notion_edited_at" = NULL WHERE "notion_page_id" IS NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "skills" DROP COLUMN "goal";
  ALTER TABLE "skills" DROP COLUMN "training_type";
  DROP TYPE "public"."enum_skills_training_type";`)
}
