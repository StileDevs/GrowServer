import { sql } from "kysely";
import { db } from "../db";
import type { AchievementRecord } from "../tables";

/** Achievement progress rows, keyed by `(player_id, achievement_key)`. */
export class AchievementDB {
  public static async listFor(playerId: number): Promise<AchievementRecord[]> {
    return db.selectFrom("achievements").selectAll().where("player_id", "=", playerId).execute();
  }

  /** Writes progress and the unlock timestamp in one upsert. */
  public static async save(playerId: number, key: string, progress: number, unlocked: boolean): Promise<void> {
    await db
      .insertInto("achievements")
      .values({
        player_id: playerId,
        achievement_key: key,
        progress,
        unlocked_at: unlocked ? new Date().toISOString() : null,
      })
      .onConflict((oc) =>
        oc.columns(["player_id", "achievement_key"]).doUpdateSet({
          progress,
          unlocked_at: unlocked ? sql`COALESCE(unlocked_at, CURRENT_TIMESTAMP)` : null,
          updated_at: sql`CURRENT_TIMESTAMP`,
        }),
      )
      .execute();
  }
}
