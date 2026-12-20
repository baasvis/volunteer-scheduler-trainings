import { MigrateUpArgs, MigrateDownArgs, sql } from '@payloadcms/db-postgres'

/**
 * Badges become names of drawn marks (src/lib/engagement/marks.ts) instead of
 * emoji. The schema change is only the column defaults; the rest converts any
 * badge already stored. The lists are copied here on purpose: a migration
 * must keep doing what it did when it was written.
 */

const MARK_KEYS = [
  'sprout', 'sprig', 'sapling', 'tree', 'grove', 'lilac',
  'knife', 'pot', 'bread', 'jar', 'cup', 'glass', 'bell', 'till', 'dishes',
  'broom', 'crate', 'shield', 'aid', 'key', 'compass', 'star',
]

/** The first version's default milestones, mapped to the new defaults. */
const OLD_DEFAULT_MILESTONES: [shifts: number, emoji: string, mark: string][] = [
  [1, '🌱', 'sprout'],
  [5, '🌿', 'sprig'],
  [10, '🌳', 'sapling'],
  [25, '🏅', 'tree'],
  [50, '🏆', 'grove'],
  [100, '💜', 'lilac'],
]

const EMOJI: [emoji: string, mark: string][] = [
  ['🌱', 'sprout'], ['🌿', 'sprig'], ['🍀', 'sprig'], ['🌳', 'tree'],
  ['🌲', 'tree'], ['🏅', 'tree'], ['🏆', 'grove'], ['💜', 'lilac'],
  ['🪻', 'lilac'], ['🌸', 'lilac'], ['🔪', 'knife'], ['🥕', 'knife'],
  ['🍲', 'pot'], ['🥘', 'pot'], ['🍳', 'pot'], ['🍞', 'bread'], ['🥖', 'bread'],
  ['🫙', 'jar'], ['☕', 'cup'], ['🍵', 'cup'], ['🍷', 'glass'], ['🍺', 'glass'],
  ['🍸', 'glass'], ['🛎️', 'bell'], ['🛎', 'bell'], ['👋', 'bell'], ['💶', 'till'],
  ['💳', 'till'], ['🧽', 'dishes'], ['🍽️', 'dishes'], ['🍽', 'dishes'],
  ['🧹', 'broom'], ['📦', 'crate'], ['🧼', 'shield'], ['🩹', 'aid'],
  ['⛑️', 'aid'], ['⛑', 'aid'], ['🔑', 'key'], ['🗝️', 'key'], ['🧭', 'compass'],
  ['⭐', 'star'], ['🌟', 'star'],
]

export async function up({ db, payload, req }: MigrateUpArgs): Promise<void> {
  await db.execute(sql`
   ALTER TABLE "skills" ALTER COLUMN "badge" SET DEFAULT 'star';
  ALTER TABLE "volunteer_settings_milestones" ALTER COLUMN "badge" SET DEFAULT 'sprout';`)

  for (const [shifts, emoji, mark] of OLD_DEFAULT_MILESTONES) {
    await db.execute(sql`
      UPDATE "volunteer_settings_milestones" SET "badge" = ${mark}
      WHERE "shifts" = ${shifts} AND trim("badge") = ${emoji};`)
  }

  for (const table of ['skills', 'volunteer_settings_milestones']) {
    for (const [emoji, mark] of EMOJI) {
      await db.execute(sql`
        UPDATE ${sql.identifier(table)} SET "badge" = ${mark}
        WHERE trim("badge") = ${emoji};`)
    }
    // Anything else (a custom emoji, a typo) becomes the plain star.
    await db.execute(sql`
      UPDATE ${sql.identifier(table)} SET "badge" = 'star'
      WHERE "badge" NOT IN (${sql.join(MARK_KEYS.map((k) => sql`${k}`), sql`, `)});`)
  }
}

export async function down({ db, payload, req }: MigrateDownArgs): Promise<void> {
  // Stored badges stay mark names: there is no single emoji to go back to.
  await db.execute(sql`
   ALTER TABLE "skills" ALTER COLUMN "badge" SET DEFAULT '⭐';
  ALTER TABLE "volunteer_settings_milestones" ALTER COLUMN "badge" DROP DEFAULT;`)
}
