import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_skills_sections" AS ENUM('food-prep', 'kitchen-service', 'foh-service', 'the-space');
  CREATE TABLE "skills_sections" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_skills_sections",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "skills" ADD COLUMN "sort_order" numeric;
  ALTER TABLE "skills_sections" ADD CONSTRAINT "skills_sections_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_sections_order_idx" ON "skills_sections" USING btree ("order");
  CREATE INDEX "skills_sections_parent_idx" ON "skills_sections" USING btree ("parent_id");`)
  // Trainings already copied from Notion have no sections, sort order or
  // badge from their emoji yet: forget when Notion last changed them, so the
  // next sync copies each one again.
  await db.execute(sql`
  UPDATE "skills" SET "notion_edited_at" = NULL WHERE "notion_page_id" IS NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "skills_sections" CASCADE;
  ALTER TABLE "skills" DROP COLUMN "sort_order";
  DROP TYPE "public"."enum_skills_sections";`)
}
