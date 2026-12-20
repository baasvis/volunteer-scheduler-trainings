import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   CREATE TABLE "skills_facts" (
  	"_order" integer NOT NULL,
  	"_parent_id" integer NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"label" varchar NOT NULL,
  	"value" varchar NOT NULL
  );
  
  CREATE TABLE "skills_steps_photos" (
  	"_order" integer NOT NULL,
  	"_parent_id" varchar NOT NULL,
  	"id" varchar PRIMARY KEY NOT NULL,
  	"notion_block_id" varchar,
  	"url" varchar,
  	"caption" varchar
  );
  
  ALTER TABLE "skills" ADD COLUMN "active" boolean DEFAULT true;
  ALTER TABLE "skills_facts" ADD CONSTRAINT "skills_facts_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
  ALTER TABLE "skills_steps_photos" ADD CONSTRAINT "skills_steps_photos_parent_id_fk" FOREIGN KEY ("_parent_id") REFERENCES "public"."skills_steps"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_facts_order_idx" ON "skills_facts" USING btree ("_order");
  CREATE INDEX "skills_facts_parent_id_idx" ON "skills_facts" USING btree ("_parent_id");
  CREATE INDEX "skills_steps_photos_order_idx" ON "skills_steps_photos" USING btree ("_order");
  CREATE INDEX "skills_steps_photos_parent_id_idx" ON "skills_steps_photos" USING btree ("_parent_id");
  CREATE INDEX "skills_active_idx" ON "skills" USING btree ("active");`)

  // Trainings already copied from Notion have no facts or photos yet: forget
  // when Notion last changed them, so the next sync copies each one again.
  await db.execute(sql`
  UPDATE "skills" SET "notion_edited_at" = NULL WHERE "notion_page_id" IS NOT NULL;`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "skills_facts" DISABLE ROW LEVEL SECURITY;
  ALTER TABLE "skills_steps_photos" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "skills_facts" CASCADE;
  DROP TABLE "skills_steps_photos" CASCADE;
  DROP INDEX "skills_active_idx";
  ALTER TABLE "skills" DROP COLUMN "active";`)
}
