import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "skills_places" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "skills_places" CASCADE;
  ALTER TABLE "skills_rels" ADD COLUMN "locations_id" integer;
  ALTER TABLE "skills_rels" ADD CONSTRAINT "skills_rels_locations_fk" FOREIGN KEY ("locations_id") REFERENCES "public"."locations"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_rels_locations_id_idx" ON "skills_rels" USING btree ("locations_id");
  DROP TYPE "public"."enum_skills_places";`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   CREATE TYPE "public"."enum_skills_places" AS ENUM('sering-centraal', 'sering-west', 'testtafel');
  CREATE TABLE "skills_places" (
  	"order" integer NOT NULL,
  	"parent_id" integer NOT NULL,
  	"value" "enum_skills_places",
  	"id" serial PRIMARY KEY NOT NULL
  );
  
  ALTER TABLE "skills_rels" DROP CONSTRAINT "skills_rels_locations_fk";
  
  DROP INDEX "skills_rels_locations_id_idx";
  ALTER TABLE "skills_places" ADD CONSTRAINT "skills_places_parent_fk" FOREIGN KEY ("parent_id") REFERENCES "public"."skills"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "skills_places_order_idx" ON "skills_places" USING btree ("order");
  CREATE INDEX "skills_places_parent_idx" ON "skills_places" USING btree ("parent_id");
  ALTER TABLE "skills_rels" DROP COLUMN "locations_id";`)
}
