import { type Kysely, sql } from "kysely";

/** Creates the remaining Phase 0.2 tables used by Phase 1, 3 and 4 modules. */
export async function up(db: Kysely<unknown>): Promise<void> {
  const tables = [
    db.schema
      .createTable("notes")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("author_id", "integer", (col) => col.notNull())
      .addColumn("content", "text", (col) => col.notNull())
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("mail")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("sender_id", "integer", (col) => col.notNull())
      .addColumn("sender_name", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("recipient_id", "integer", (col) => col.notNull())
      .addColumn("recipient_name", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("subject", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("body", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("item_id", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("item_count", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("read_at", "text")
      .addColumn("expires_at", "text")
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("factions")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("name", "text", (col) => col.notNull())
      .addColumn("description", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("color", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("faction_members")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("faction_id", "integer", (col) => col.notNull())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("role_id", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("joined_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("faction_scores")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("faction_id", "integer", (col) => col.notNull())
      .addColumn("world_name", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("points", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("balloon_scores")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("world_name", "text", (col) => col.notNull())
      .addColumn("player_id", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("player_name", "text", (col) => col.notNull().defaultTo(""))
      .addColumn("points", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("orders")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("product_id", "text", (col) => col.notNull())
      .addColumn("price_cents", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("currency", "text", (col) => col.notNull().defaultTo("USD"))
      .addColumn("status", "text", (col) => col.notNull().defaultTo("pending"))
      .addColumn("receipt", "text")
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("world_ratings")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("world_name", "text", (col) => col.notNull())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("rating", "integer", (col) => col.notNull())
      .addColumn("comment", "text")
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("votw_entries")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("world_name", "text", (col) => col.notNull())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("week_key", "text", (col) => col.notNull())
      .addColumn("votes", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("created_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("pets")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("pet_key", "text", (col) => col.notNull())
      .addColumn("level", "integer", (col) => col.notNull().defaultTo(1))
      .addColumn("xp", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("silkworms")
      .ifNotExists()
      .addColumn("player_id", "integer", (col) => col.primaryKey())
      .addColumn("fed", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("silk_color", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("saddle", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("leash", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),

    db.schema
      .createTable("artifacts")
      .ifNotExists()
      .addColumn("id", "integer", (col) => col.primaryKey().autoIncrement())
      .addColumn("player_id", "integer", (col) => col.notNull())
      .addColumn("artifact_key", "text", (col) => col.notNull())
      .addColumn("level", "integer", (col) => col.notNull().defaultTo(1))
      .addColumn("equipped", "integer", (col) => col.notNull().defaultTo(0))
      .addColumn("updated_at", "text", (col) => col.notNull().defaultTo(sql`CURRENT_TIMESTAMP`)),
  ];
  for (const table of tables) await table.execute();

  for (const [name, columns] of [
    ["idx_mail_recipient", ["mail", ["recipient_id", "id"]]],
    ["idx_faction_members_player", ["faction_members", ["player_id"]]],
    ["idx_faction_scores_faction", ["faction_scores", ["faction_id"]]],
    ["idx_balloon_world", ["balloon_scores", ["world_name"]]],
    ["idx_world_ratings_world", ["world_ratings", ["world_name"]]],
    ["idx_votw_week", ["votw_entries", ["week_key", "votes"]]],
    ["idx_pets_player", ["pets", ["player_id"]]],
    ["idx_artifacts_player", ["artifacts", ["player_id"]]],
  ] as const) {
    const [table, cols] = columns;
    await db.schema
      .createIndex(name)
      .on(table as never)
      .columns(cols as never)
      .ifNotExists()
      .execute();
  }
}

export async function down(db: Kysely<unknown>): Promise<void> {
  for (const table of [
    "artifacts",
    "silkworms",
    "pets",
    "votw_entries",
    "world_ratings",
    "orders",
    "balloon_scores",
    "faction_scores",
    "faction_members",
    "factions",
    "mail",
    "notes",
  ]) {
    await db.schema.dropTable(table as never).ifExists().execute();
  }
}
