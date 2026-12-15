import { sql } from "kysely";
import { db } from "../db";
import type { FriendRecord, IgnoreRecord, NotebookRecord, ReportRecord } from "../tables";

/**
 * Friendships, ignore lists, reports and the private notebook.
 * Every read hides soft-deleted rows.
 */
export class FriendDB {
  public static async listFor(playerId: number): Promise<FriendRecord[]> {
    return db
      .selectFrom("friends")
      .selectAll()
      .where("player_id", "=", playerId)
      .where("deleted_at", "is", null)
      .execute();
  }

  /** Adds a single direction; the caller adds the reverse row as well. */
  public static async add(playerId: number, friendPlayerId: number): Promise<void> {
    const existing = await db
      .selectFrom("friends")
      .select(["id", "deleted_at"])
      .where("player_id", "=", playerId)
      .where("friend_player_id", "=", friendPlayerId)
      .executeTakeFirst();

    if (existing) {
      if (existing.deleted_at === null) return;
      await db.updateTable("friends").set({ deleted_at: null, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", existing.id).execute();
      return;
    }

    await db.insertInto("friends").values({ player_id: playerId, friend_player_id: friendPlayerId }).execute();
  }

  public static async remove(playerId: number, friendPlayerId: number): Promise<void> {
    await db
      .updateTable("friends")
      .set({ deleted_at: sql`CURRENT_TIMESTAMP`, updated_at: sql`CURRENT_TIMESTAMP` })
      .where("player_id", "=", playerId)
      .where("friend_player_id", "=", friendPlayerId)
      .where("deleted_at", "is", null)
      .execute();
  }
}

export class IgnoreDB {
  public static async listFor(playerId: number): Promise<IgnoreRecord[]> {
    return db
      .selectFrom("ignores")
      .selectAll()
      .where("player_id", "=", playerId)
      .where("deleted_at", "is", null)
      .execute();
  }

  public static async add(playerId: number, ignoredPlayerId: number): Promise<void> {
    const existing = await db
      .selectFrom("ignores")
      .select(["id", "deleted_at"])
      .where("player_id", "=", playerId)
      .where("ignored_player_id", "=", ignoredPlayerId)
      .executeTakeFirst();

    if (existing) {
      if (existing.deleted_at === null) return;
      await db.updateTable("ignores").set({ deleted_at: null, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", existing.id).execute();
      return;
    }

    await db.insertInto("ignores").values({ player_id: playerId, ignored_player_id: ignoredPlayerId }).execute();
  }

  public static async remove(playerId: number, ignoredPlayerId: number): Promise<void> {
    await db
      .updateTable("ignores")
      .set({ deleted_at: sql`CURRENT_TIMESTAMP`, updated_at: sql`CURRENT_TIMESTAMP` })
      .where("player_id", "=", playerId)
      .where("ignored_player_id", "=", ignoredPlayerId)
      .where("deleted_at", "is", null)
      .execute();
  }
}

export class ReportDB {
  public static async create(report: {
    reporterPlayerId: number;
    targetPlayerId: number;
    targetName: string;
    reason: string;
    worldName: string;
  }): Promise<ReportRecord> {
    return db
      .insertInto("reports")
      .values({
        reporter_player_id: report.reporterPlayerId,
        target_player_id: report.targetPlayerId,
        target_name: report.targetName,
        reason: report.reason,
        world_name: report.worldName,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  public static async listOpen(limit = 50): Promise<ReportRecord[]> {
    return db.selectFrom("reports").selectAll().where("resolved_at", "is", null).orderBy("id", "desc").limit(limit).execute();
  }

  /** Open report filed by the same reporter for the same world/target. */
  public static async findOpenDuplicate(reporterPlayerId: number, worldName: string, targetPlayerId: number): Promise<ReportRecord | undefined> {
    return db
      .selectFrom("reports")
      .selectAll()
      .where("reporter_player_id", "=", reporterPlayerId)
      .where("world_name", "=", worldName)
      .where("target_player_id", "=", targetPlayerId)
      .where("resolved_at", "is", null)
      .executeTakeFirst();
  }

  /** Removes the reporter's own open world report. */
  public static async removeForReporter(reporterPlayerId: number, worldName: string): Promise<number> {
    const result = await db
      .deleteFrom("reports")
      .where("reporter_player_id", "=", reporterPlayerId)
      .where("world_name", "=", worldName)
      .where("target_player_id", "=", 0)
      .where("resolved_at", "is", null)
      .executeTakeFirst();
    return Number(result.numDeletedRows ?? 0);
  }

  /** Resolves every open report for a world, used by moderators. */
  public static async resolveOpenForWorld(worldName: string, resolvedBy: number): Promise<number> {
    const result = await db
      .updateTable("reports")
      .set({ resolved_at: sql`CURRENT_TIMESTAMP`, resolved_by: resolvedBy, updated_at: sql`CURRENT_TIMESTAMP` })
      .where("world_name", "=", worldName)
      .where("resolved_at", "is", null)
      .executeTakeFirst();
    return Number(result.numUpdatedRows ?? 0);
  }

  public static async listOpenForTarget(targetPlayerId: number, limit = 20): Promise<ReportRecord[]> {
    return db
      .selectFrom("reports")
      .selectAll()
      .where("target_player_id", "=", targetPlayerId)
      .where("resolved_at", "is", null)
      .orderBy("id", "desc")
      .limit(limit)
      .execute();
  }

  public static async resolve(id: number, resolvedBy: number): Promise<void> {
    await db
      .updateTable("reports")
      .set({ resolved_at: sql`CURRENT_TIMESTAMP`, resolved_by: resolvedBy, updated_at: sql`CURRENT_TIMESTAMP` })
      .where("id", "=", id)
      .execute();
  }
}

export class NotebookDB {
  public static async get(playerId: number): Promise<NotebookRecord | undefined> {
    return db.selectFrom("notebooks").selectAll().where("player_id", "=", playerId).executeTakeFirst();
  }

  public static async save(playerId: number, content: string): Promise<void> {
    const existing = await NotebookDB.get(playerId);
    if (existing) {
      await db.updateTable("notebooks").set({ content, updated_at: sql`CURRENT_TIMESTAMP` }).where("player_id", "=", playerId).execute();
      return;
    }
    await db.insertInto("notebooks").values({ player_id: playerId, content }).execute();
  }
}
