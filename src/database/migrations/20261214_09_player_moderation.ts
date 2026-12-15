import type { Kysely } from "kysely";

/** Adds the mute/ban expiry timestamps used by the moderation tools. */
export async function up(db: Kysely<unknown>): Promise<void> {
  for (const column of ["muted_until", "banned_until", "moderation_note"]) {
    try {
      await db.schema.alterTable("players").addColumn(column, "text").execute();
    } catch {}
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const column of ["muted_until", "banned_until", "moderation_note"]) {
    try {
      await db.schema.alterTable("players").dropColumn(column).execute();
    } catch {}
  }
}
