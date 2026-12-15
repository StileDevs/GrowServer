import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("achievements")
    .ifNotExists()
    .addColumn("player_id", "integer", (col) => col.notNull())
    .addColumn("achievement_key", "text", (col) => col.notNull())
    .addColumn("progress", "integer", (col) => col.notNull().defaultTo(0))
    .addColumn("unlocked_at", "text")
    .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addPrimaryKeyConstraint("pk_achievements", ["player_id", "achievement_key"])
    .execute();

  await db.schema
    .createTable("notebooks")
    .ifNotExists()
    .addColumn("player_id", "integer", (col) => col.primaryKey())
    .addColumn("content", "text", (col) => col.notNull().defaultTo(""))
    .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("notebooks").ifExists().execute();
  await db.schema.dropTable("achievements").ifExists().execute();
}
