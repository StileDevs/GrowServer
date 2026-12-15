import { type Kysely, sql } from "kysely";

export async function up(db: Kysely<unknown>): Promise<void> {
  await db.schema
    .createTable("friends")
    .ifNotExists()
    .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
    .addColumn("player_id", "integer", (col) => col.notNull())
    .addColumn("friend_player_id", "integer", (col) => col.notNull())
    .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("deleted_at", "text")
    .execute();

  await db.schema.createIndex("idx_friends_player").on("friends").columns(["player_id", "friend_player_id"]).ifNotExists().execute();
  await db.schema.createIndex("idx_friends_deleted_at").on("friends").column("deleted_at").ifNotExists().execute();

  await db.schema
    .createTable("ignores")
    .ifNotExists()
    .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
    .addColumn("player_id", "integer", (col) => col.notNull())
    .addColumn("ignored_player_id", "integer", (col) => col.notNull())
    .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("deleted_at", "text")
    .execute();

  await db.schema.createIndex("idx_ignores_player").on("ignores").columns(["player_id", "ignored_player_id"]).ifNotExists().execute();
  await db.schema.createIndex("idx_ignores_deleted_at").on("ignores").column("deleted_at").ifNotExists().execute();

  await db.schema
    .createTable("reports")
    .ifNotExists()
    .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
    .addColumn("reporter_player_id", "integer", (col) => col.notNull())
    .addColumn("target_player_id", "integer", (col) => col.notNull())
    .addColumn("target_name", "text", (col) => col.notNull().defaultTo(""))
    .addColumn("reason", "text", (col) => col.notNull().defaultTo(""))
    .addColumn("world_name", "text", (col) => col.notNull().defaultTo(""))
    .addColumn("resolved_at", "text")
    .addColumn("resolved_by", "integer")
    .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
    .execute();

  await db.schema.createIndex("idx_reports_open").on("reports").column("resolved_at").ifNotExists().execute();
  await db.schema.createIndex("idx_reports_target").on("reports").column("target_player_id").ifNotExists().execute();
}

export async function down(db: Kysely<unknown>): Promise<void> {
  await db.schema.dropTable("reports").ifExists().execute();
  await db.schema.dropTable("ignores").ifExists().execute();
  await db.schema.dropTable("friends").ifExists().execute();
}
