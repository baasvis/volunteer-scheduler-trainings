import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_sections_kind" AS ENUM('help', 'join');
  ALTER TABLE "sections" ADD COLUMN "kind" "enum_sections_kind" DEFAULT 'help';
  ALTER TABLE "sections" ADD COLUMN "start_date" timestamp(3) with time zone;
  ALTER TABLE "sections" ADD COLUMN "end_date" timestamp(3) with time zone;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "sections" DROP COLUMN "kind";
  ALTER TABLE "sections" DROP COLUMN "start_date";
  ALTER TABLE "sections" DROP COLUMN "end_date";
  DROP TYPE "public"."enum_sections_kind";`)
}
