import type { Kysely } from "kysely";

/** Adds the profile customization fields (title and unlocked Growmojis). */
export async function up(db: Kysely<unknown>): Promise<void> {
  for (const column of ["title", "growmojis"]) {
    try {
      await db.schema.alterTable("players").addColumn(column, "text").execute();
    } catch {}
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const column of ["title", "growmojis"]) {
    try {
      await db.schema.alterTable("players").dropColumn(column).execute();
    } catch {}
  }
}
