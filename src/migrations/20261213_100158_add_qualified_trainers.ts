import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "training_step_ticks" ADD COLUMN "trainer_id" integer;
  ALTER TABLE "volunteer_settings" ADD COLUMN "trainer_skill_id" integer;
  ALTER TABLE "training_step_ticks" ADD CONSTRAINT "training_step_ticks_trainer_id_users_id_fk" FOREIGN KEY ("trainer_id") REFERENCES "public"."users"("id") ON DELETE set null ON UPDATE no action;
  ALTER TABLE "volunteer_settings" ADD CONSTRAINT "volunteer_settings_trainer_skill_id_skills_id_fk" FOREIGN KEY ("trainer_skill_id") REFERENCES "public"."skills"("id") ON DELETE set null ON UPDATE no action;
  CREATE INDEX "training_step_ticks_trainer_idx" ON "training_step_ticks" USING btree ("trainer_id");
  CREATE INDEX "volunteer_settings_trainer_skill_idx" ON "volunteer_settings" USING btree ("trainer_skill_id");`)

  // Trainer ticks so far were made on the learner's own phone, so no
  // qualified trainer is known for them. Steps of trainings not yet earned
  // go back to waiting.
  await db.execute(sql`
   UPDATE "training_step_ticks" AS tick SET "trainer_ticked_at" = NULL
   WHERE NOT EXISTS (
     SELECT 1 FROM "skill_awards" AS award
     WHERE award."user_id" = tick."user_id" AND award."skill_id" = tick."skill_id"
   );`)
}

// The trainer ticks cleared in up stay cleared
export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "training_step_ticks" DROP CONSTRAINT "training_step_ticks_trainer_id_users_id_fk";
  
  ALTER TABLE "volunteer_settings" DROP CONSTRAINT "volunteer_settings_trainer_skill_id_skills_id_fk";
  
  DROP INDEX "training_step_ticks_trainer_idx";
  DROP INDEX "volunteer_settings_trainer_skill_idx";
  ALTER TABLE "training_step_ticks" DROP COLUMN "trainer_id";
  ALTER TABLE "volunteer_settings" DROP COLUMN "trainer_skill_id";`)
}
