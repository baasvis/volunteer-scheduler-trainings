import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TYPE "public"."enum_skill_awards_source" ADD VALUE 'steps';
  CREATE TABLE "training_step_ticks" (
  	"id" serial PRIMARY KEY NOT NULL,
  	"user_id" integer NOT NULL,
  	"skill_id" integer NOT NULL,
  	"step" varchar NOT NULL,
  	"learner_ticked_at" timestamp(3) with time zone,
  	"trainer_ticked_at" timestamp(3) with time zone,
  	"updated_at" timestamp(3) with time zone DEFAULT now() NOT NULL,
  	"created_at" timestamp(3) with time zone DEFAULT now() NOT NULL
  );
  
  ALTER TABLE "payload_locked_documents_rels" ADD COLUMN "training_step_ticks_id" integer;
  ALTER TABLE "training_step_ticks" ADD CONSTRAINT "training_step_ticks_user_id_users_id_fk" FOREIGN KEY ("user_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "training_step_ticks" ADD CONSTRAINT "training_step_ticks_skill_id_skills_id_fk" FOREIGN KEY ("skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "training_step_ticks_user_idx" ON "training_step_ticks" USING btree ("user_id");
  CREATE INDEX "training_step_ticks_skill_idx" ON "training_step_ticks" USING btree ("skill_id");
  CREATE INDEX "training_step_ticks_updated_at_idx" ON "training_step_ticks" USING btree ("updated_at");
  CREATE INDEX "training_step_ticks_created_at_idx" ON "training_step_ticks" USING btree ("created_at");
  CREATE UNIQUE INDEX "user_skill_step_idx" ON "training_step_ticks" USING btree ("user_id","skill_id","step");
  ALTER TABLE "payload_locked_documents_rels" ADD CONSTRAINT "payload_locked_documents_rels_training_step_ticks_fk" FOREIGN KEY ("training_step_ticks_id") REFERENCES "public"."training_step_ticks"("id") ON DELETE cascade ON UPDATE no action;
  CREATE INDEX "payload_locked_documents_rels_training_step_ticks_id_idx" ON "payload_locked_documents_rels" USING btree ("training_step_ticks_id");`)
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "training_step_ticks" DISABLE ROW LEVEL SECURITY;
  DROP TABLE "training_step_ticks" CASCADE;
  ALTER TABLE "payload_locked_documents_rels" DROP CONSTRAINT IF EXISTS "payload_locked_documents_rels_training_step_ticks_fk";
  
  ALTER TABLE "skill_awards" ALTER COLUMN "source" SET DATA TYPE text;
  UPDATE "skill_awards" SET "source" = 'training' WHERE "source" = 'steps';
  ALTER TABLE "skill_awards" ALTER COLUMN "source" SET DEFAULT 'coordinator'::text;
  DROP TYPE "public"."enum_skill_awards_source";
  CREATE TYPE "public"."enum_skill_awards_source" AS ENUM('training', 'coordinator');
  ALTER TABLE "skill_awards" ALTER COLUMN "source" SET DEFAULT 'coordinator'::"public"."enum_skill_awards_source";
  ALTER TABLE "skill_awards" ALTER COLUMN "source" SET DATA TYPE "public"."enum_skill_awards_source" USING "source"::"public"."enum_skill_awards_source";
  DROP INDEX "payload_locked_documents_rels_training_step_ticks_id_idx";
  ALTER TABLE "payload_locked_documents_rels" DROP COLUMN "training_step_ticks_id";`)
}
