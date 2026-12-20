import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_skills_places" AS ENUM('sering-centraal', 'sering-west', 'testtafel');
  CREATE TABLE "skills_places" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_skills_places",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "skills_places" ADD CONSTRAINT "skills_places_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_places_order_idx" ON "skills_places" USING btree ("order");
  CREATE INDEX "skills_places_parent_idx" ON "skills_places" USING btree ("parent_id");`)
  // Trainings already copied from Notion have no locations yet: forget when
  // Notion last changed them, so the next sync copies each one again.
  await db.execute(sql`
  UPDATE "skills" SET "notion_edited_at" = NULL WHERE "notion_page_id" IS NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   DROP TABLE "skills_places" CASCADE;
  DROP TYPE "public"."enum_skills_places";`)
}
