import { sql } from "kysely";
import { db } from "../db";
import type {
  ArtifactRecord,
  BalloonScoreRecord,
  FactionMemberRecord,
  FactionRecord,
  FactionScoreRecord,
  MailRecord,
  NoteRecord,
  OrderRecord,
  PetRecord,
  SilkwormRecord,
  VotwEntryRecord,
  WorldRatingRecord,
} from "../tables";

export class NoteDB {
  public static async listFor(playerId: number): Promise<NoteRecord[]> {
    return db.selectFrom("notes").selectAll().where("player_id", "=", playerId).orderBy("created_at", "desc").execute();
  }

  public static async add(playerId: number, authorId: number, content: string): Promise<void> {
    await db.insertInto("notes").values({ player_id: playerId, author_id: authorId, content }).execute();
  }
}

export class MailDB {
  public static async listFor(recipientId: number): Promise<MailRecord[]> {
    const now = new Date().toISOString();
    return db
      .selectFrom("mail")
      .selectAll()
      .where("recipient_id", "=", recipientId)
      .where((eb) => eb.or([eb("expires_at", "is", null), eb("expires_at", ">", now)]))
      .orderBy("id", "desc")
      .execute();
  }

  public static async send(input: {
    senderId: number;
    senderName: string;
    recipientId: number;
    recipientName: string;
    subject: string;
    body: string;
    itemId?: number;
    itemCount?: number;
  }): Promise<MailRecord> {
    const expiresAt = new Date(Date.now() + 30 * 86_400_000).toISOString();
    return db
      .insertInto("mail")
      .values({
        sender_id: input.senderId,
        sender_name: input.senderName,
        recipient_id: input.recipientId,
        recipient_name: input.recipientName,
        subject: input.subject,
        body: input.body,
        item_id: input.itemId ?? 0,
        item_count: input.itemCount ?? 0,
        expires_at: expiresAt,
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  public static async markRead(id: number): Promise<void> {
    await db.updateTable("mail").set({ read_at: new Date().toISOString(), updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", id).execute();
  }

  public static async claimItem(id: number): Promise<MailRecord | undefined> {
    const row = await db.selectFrom("mail").selectAll().where("id", "=", id).executeTakeFirst();
    if (!row || row.item_count <= 0) return row;
    await db.updateTable("mail").set({ item_count: 0, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", id).execute();
    return row;
  }
}

const DEFAULT_FACTIONS = [
  { name: "Red", description: "The Red faction.", color: "red" },
  { name: "Green", description: "The Green faction.", color: "green" },
  { name: "Blue", description: "The Blue faction.", color: "blue" },
];

export class FactionDB {
  public static async ensureDefaults(): Promise<FactionRecord[]> {
    let rows = await db.selectFrom("factions").selectAll().orderBy("id", "asc").execute();
    if (rows.length === 0) {
      for (const faction of DEFAULT_FACTIONS) {
        await db.insertInto("factions").values(faction).execute();
      }
      rows = await db.selectFrom("factions").selectAll().orderBy("id", "asc").execute();
    }
    return rows;
  }

  public static async list(): Promise<FactionRecord[]> {
    return this.ensureDefaults();
  }

  public static async memberOf(playerId: number): Promise<FactionMemberRecord | undefined> {
    return db.selectFrom("faction_members").selectAll().where("player_id", "=", playerId).executeTakeFirst();
  }

  public static async join(playerId: number, factionId: number): Promise<void> {
    const existing = await this.memberOf(playerId);
    if (existing) {
      await db.updateTable("faction_members").set({ faction_id: factionId, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", existing.id).execute();
      return;
    }
    await db.insertInto("faction_members").values({ faction_id: factionId, player_id: playerId }).execute();
  }

  public static async leave(playerId: number): Promise<void> {
    await db.deleteFrom("faction_members").where("player_id", "=", playerId).execute();
  }

  public static async addScore(factionId: number, worldName: string, points: number): Promise<void> {
    await db.insertInto("faction_scores").values({ faction_id: factionId, world_name: worldName, points }).execute();
  }

  public static async ranking(): Promise<Array<{ faction: FactionRecord; score: number; members: number }>> {
    const factions = await this.ensureDefaults();
    const scores = await db.selectFrom("faction_scores").select(["faction_id", "points"]).execute();
    const members = await db.selectFrom("faction_members").select(["faction_id"]).execute();
    return factions
      .map((faction) => ({
        faction,
        score: scores.filter((row) => row.faction_id === faction.id).reduce((sum, row) => sum + row.points, 0),
        members: members.filter((row) => row.faction_id === faction.id).length,
      }))
      .sort((a, b) => b.score - a.score);
  }
}

export class BalloonWarDB {
  public static async addScore(worldName: string, playerId: number, playerName: string, points: number): Promise<number> {
    const existing = await db
      .selectFrom("balloon_scores")
      .selectAll()
      .where("world_name", "=", worldName)
      .where("player_id", "=", playerId)
      .executeTakeFirst();
    if (existing) {
      const next = existing.points + points;
      await db
        .updateTable("balloon_scores")
        .set({ points: next, player_name: playerName, updated_at: sql`CURRENT_TIMESTAMP` })
        .where("id", "=", existing.id)
        .execute();
      return next;
    }
    await db.insertInto("balloon_scores").values({ world_name: worldName, player_id: playerId, player_name: playerName, points }).execute();
    return points;
  }

  public static async worldScore(worldName: string): Promise<number> {
    const rows = await db.selectFrom("balloon_scores").select("points").where("world_name", "=", worldName).execute();
    return rows.reduce((sum, row) => sum + row.points, 0);
  }

  public static async leaderboard(limit = 10): Promise<BalloonScoreRecord[]> {
    const rows = await db.selectFrom("balloon_scores").selectAll().execute();
    const totals = new Map<string, number>();
    for (const row of rows) totals.set(row.world_name, (totals.get(row.world_name) ?? 0) + row.points);
    return [...rows]
      .map((row) => ({ ...row, points: totals.get(row.world_name) ?? row.points }))
      .sort((a, b) => b.points - a.points)
      .slice(0, limit);
  }
}

export class OrderDB {
  public static async create(input: { playerId: number; productId: string; priceCents: number; currency?: string }): Promise<OrderRecord> {
    return db
      .insertInto("orders")
      .values({
        player_id: input.playerId,
        product_id: input.productId,
        price_cents: input.priceCents,
        currency: input.currency ?? "USD",
        status: "pending",
      })
      .returningAll()
      .executeTakeFirstOrThrow();
  }

  public static async getById(id: number): Promise<OrderRecord | undefined> {
    return db.selectFrom("orders").selectAll().where("id", "=", id).executeTakeFirst();
  }

  public static async listFor(playerId: number): Promise<OrderRecord[]> {
    return db.selectFrom("orders").selectAll().where("player_id", "=", playerId).orderBy("id", "desc").execute();
  }

  public static async updateStatus(id: number, status: string, receipt?: string): Promise<void> {
    await db
      .updateTable("orders")
      .set({ status, receipt: receipt ?? null, updated_at: sql`CURRENT_TIMESTAMP` })
      .where("id", "=", id)
      .execute();
  }
}

export class RatingDB {
  public static async rate(worldName: string, playerId: number, rating: number, comment?: string): Promise<void> {
    const clamped = Math.max(1, Math.min(5, Math.round(rating)));
    const existing = await db
      .selectFrom("world_ratings")
      .select(["id"])
      .where("world_name", "=", worldName)
      .where("player_id", "=", playerId)
      .executeTakeFirst();
    if (existing) {
      await db
        .updateTable("world_ratings")
        .set({ rating: clamped, comment: comment ?? null, updated_at: sql`CURRENT_TIMESTAMP` })
        .where("id", "=", existing.id)
        .execute();
      return;
    }
    await db.insertInto("world_ratings").values({ world_name: worldName, player_id: playerId, rating: clamped, comment: comment ?? null }).execute();
  }

  public static async listFor(worldName: string): Promise<WorldRatingRecord[]> {
    return db.selectFrom("world_ratings").selectAll().where("world_name", "=", worldName).orderBy("id", "desc").execute();
  }

  public static async summary(worldName: string): Promise<{ count: number; average: number }> {
    const rows = await this.listFor(worldName);
    if (rows.length === 0) return { count: 0, average: 0 };
    return { count: rows.length, average: rows.reduce((sum, row) => sum + row.rating, 0) / rows.length };
  }

  public static async top(limit = 10): Promise<Array<{ worldName: string; average: number; count: number }>> {
    const rows = await db.selectFrom("world_ratings").selectAll().execute();
    const grouped = new Map<string, number[]>();
    for (const row of rows) {
      const list = grouped.get(row.world_name) ?? [];
      list.push(row.rating);
      grouped.set(row.world_name, list);
    }
    return [...grouped.entries()]
      .map(([worldName, ratings]) => ({
        worldName,
        average: ratings.reduce((sum, rating) => sum + rating, 0) / ratings.length,
        count: ratings.length,
      }))
      .sort((a, b) => b.average - a.average || b.count - a.count)
      .slice(0, limit);
  }
}

export function currentWeekKey(date = new Date()): string {
  const year = date.getUTCFullYear();
  const start = Date.UTC(year, 0, 1);
  const week = Math.ceil(((date.getTime() - start) / 86_400_000 + new Date(start).getUTCDay() + 1) / 7);
  return `${year}-W${String(week).padStart(2, "0")}`;
}

export class VotwDB {
  public static async nominate(worldName: string, playerId: number): Promise<VotwEntryRecord> {
    const weekKey = currentWeekKey();
    const existing = await db
      .selectFrom("votw_entries")
      .selectAll()
      .where("world_name", "=", worldName)
      .where("week_key", "=", weekKey)
      .executeTakeFirst();
    if (existing) return existing;
    return db.insertInto("votw_entries").values({ world_name: worldName, player_id: playerId, week_key: weekKey }).returningAll().executeTakeFirstOrThrow();
  }

  public static async vote(worldName: string, playerId: number): Promise<number> {
    const entry = await this.nominate(worldName, playerId);
    await db.updateTable("votw_entries").set({ votes: entry.votes + 1, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", entry.id).execute();
    return entry.votes + 1;
  }

  public static async top(weekKey = currentWeekKey(), limit = 10): Promise<VotwEntryRecord[]> {
    return db.selectFrom("votw_entries").selectAll().where("week_key", "=", weekKey).orderBy("votes", "desc").limit(limit).execute();
  }
}

export class PetDB {
  public static async listFor(playerId: number): Promise<PetRecord[]> {
    return db.selectFrom("pets").selectAll().where("player_id", "=", playerId).orderBy("id", "asc").execute();
  }

  public static async add(playerId: number, petKey: string): Promise<PetRecord> {
    return db.insertInto("pets").values({ player_id: playerId, pet_key: petKey }).returningAll().executeTakeFirstOrThrow();
  }

  public static async save(playerId: number, petKey: string, level: number, xp: number): Promise<void> {
    const existing = await db.selectFrom("pets").select(["id"]).where("player_id", "=", playerId).where("pet_key", "=", petKey).executeTakeFirst();
    if (existing) {
      await db.updateTable("pets").set({ level, xp, updated_at: sql`CURRENT_TIMESTAMP` }).where("id", "=", existing.id).execute();
      return;
    }
    await db.insertInto("pets").values({ player_id: playerId, pet_key: petKey, level, xp }).execute();
  }
}

export class SilkwormDB {
  public static async get(playerId: number): Promise<SilkwormRecord | undefined> {
    return db.selectFrom("silkworms").selectAll().where("player_id", "=", playerId).executeTakeFirst();
  }

  public static async save(playerId: number, input: { fed: number; silkColor: number; saddle?: number; leash?: number }): Promise<void> {
    const existing = await this.get(playerId);
    if (existing) {
      await db
        .updateTable("silkworms")
        .set({ fed: input.fed, silk_color: input.silkColor, saddle: input.saddle ?? existing.saddle, leash: input.leash ?? existing.leash, updated_at: sql`CURRENT_TIMESTAMP` })
        .where("player_id", "=", playerId)
        .execute();
      return;
    }
    await db
      .insertInto("silkworms")
      .values({ player_id: playerId, fed: input.fed, silk_color: input.silkColor, saddle: input.saddle ?? 0, leash: input.leash ?? 0 })
      .execute();
  }
}

export class ArtifactDB {
  public static async listFor(playerId: number): Promise<ArtifactRecord[]> {
    return db.selectFrom("artifacts").selectAll().where("player_id", "=", playerId).orderBy("id", "asc").execute();
  }

  public static async save(playerId: number, artifactKey: string, level: number, equipped: boolean): Promise<void> {
    const existing = await db
      .selectFrom("artifacts")
      .select(["id"])
      .where("player_id", "=", playerId)
      .where("artifact_key", "=", artifactKey)
      .executeTakeFirst();
    if (existing) {
      await db
        .updateTable("artifacts")
        .set({ level, equipped: equipped ? 1 : 0, updated_at: sql`CURRENT_TIMESTAMP` })
        .where("id", "=", existing.id)
        .execute();
      return;
    }
    await db.insertInto("artifacts").values({ player_id: playerId, artifact_key: artifactKey, level, equipped: equipped ? 1 : 0 }).execute();
  }
}
