import type { Kysely } from "kysely";

/** Adds the persisted player settings bitmask used by the social options. */
export async function up(db: Kysely<unknown>): Promise<void> {
  try {
    await db.schema
      .alterTable("players")
      .addColumn("settings_flags", "integer", (col) => col.notNull().defaultTo(0))
      .execute();
  } catch {}
}

export async function down(db: Kysely<unknown>): Promise<void> {
  try {
    await db.schema.alterTable("players").dropColumn("settings_flags").execute();
  } catch {}
}
