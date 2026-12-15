import { Collection } from "../../utils/collection";
import { FriendDB, IgnoreDB, NotebookDB } from "../../database/services/social-db";
import { AchievementDB } from "../../database/services/achievement-db";
import { ArtifactDB, FactionDB, PetDB, SilkwormDB } from "../../database/services/phase3-db";
import type { PetRecord } from "../../database/tables";

/** Achievement progress and unlock state for one key. */
export interface AchievementProgress {
  progress: number;
  unlocked: boolean;
}

/** Minimal battle pet shape, expanded by the pets module. */
export interface PetState {
  id: number;
  level: number;
  xp: number;
}

/** Minimal silkworm shape, expanded by the silkworm module. */
export interface SilkwormState {
  fed: number;
  silkColor: number;
  saddle: number;
  leash: number;
}

/** Minimal artifact shape, expanded by the artifacts module. */
export interface ArtifactState {
  equipped: string[];
  upgrades: Record<string, number>;
}

/** Base class for per-player registries loaded on first use. */
abstract class LazyPlayerRegistry {
  private loaded = false;
  private loading: Promise<void> | null = null;

  protected constructor(private readonly getOwnerId: () => number) {}

  protected get playerId(): number {
    return this.getOwnerId();
  }

  public get isLoaded(): boolean {
    return this.loaded;
  }

  /** Loads the registry once the player has a database id; safe to call repeatedly. */
  public async ensureLoaded(): Promise<void> {
    if (this.loaded) return;
    const playerId = this.playerId;
    if (playerId <= 0) return;
    if (!this.loading) {
      this.loading = this.load(playerId)
        .then(() => {
          this.loaded = true;
        })
        .finally(() => {
          this.loading = null;
        });
    }
    await this.loading;
  }

  protected abstract load(playerId: number): Promise<void>;
}

/** Friend player ids cached from the `friends` table. */
export class FriendRegistry extends LazyPlayerRegistry {
  private friendIds = new Set<number>();

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const rows = await FriendDB.listFor(playerId);
    this.friendIds = new Set(rows.map((row) => row.friend_player_id));
  }

  public has(friendPlayerId: number): boolean {
    return this.friendIds.has(friendPlayerId);
  }

  public get size(): number {
    return this.friendIds.size;
  }

  public ids(): number[] {
    return [...this.friendIds];
  }

  /** Persists both directions of the friendship and adds it to the cache. */
  public async add(friendPlayerId: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0 || playerId === friendPlayerId) return;
    await FriendDB.add(playerId, friendPlayerId);
    await FriendDB.add(friendPlayerId, playerId);
    this.friendIds.add(friendPlayerId);
  }

  /** Removes both directions of the friendship and drops it from the cache. */
  public async remove(friendPlayerId: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await FriendDB.remove(playerId, friendPlayerId);
    await FriendDB.remove(friendPlayerId, playerId);
    this.friendIds.delete(friendPlayerId);
  }

  /** Mirrors a friendship added from the other player's side. */
  public syncAdd(friendPlayerId: number): void {
    if (this.isLoaded) this.friendIds.add(friendPlayerId);
  }

  /** Mirrors a friendship removed from the other player's side. */
  public syncRemove(friendPlayerId: number): void {
    if (this.isLoaded) this.friendIds.delete(friendPlayerId);
  }
}

/** Ignored player ids cached from the `ignores` table (single direction). */
export class IgnoreRegistry extends LazyPlayerRegistry {
  private ignoredIds = new Set<number>();

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const rows = await IgnoreDB.listFor(playerId);
    this.ignoredIds = new Set(rows.map((row) => row.ignored_player_id));
  }

  public has(ignoredPlayerId: number): boolean {
    return this.ignoredIds.has(ignoredPlayerId);
  }

  public get size(): number {
    return this.ignoredIds.size;
  }

  public ids(): number[] {
    return [...this.ignoredIds];
  }

  public async add(ignoredPlayerId: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0 || playerId === ignoredPlayerId) return;
    await IgnoreDB.add(playerId, ignoredPlayerId);
    this.ignoredIds.add(ignoredPlayerId);
  }

  public async remove(ignoredPlayerId: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await IgnoreDB.remove(playerId, ignoredPlayerId);
    this.ignoredIds.delete(ignoredPlayerId);
  }
}

/** Achievement progress cached from the `achievements` table. */
export class AchievementRegistry extends LazyPlayerRegistry {
  private progress: Collection<string, AchievementProgress> = new Collection();

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const rows = await AchievementDB.listFor(playerId);
    this.progress = new Collection(rows.map((row) => [row.achievement_key, { progress: row.progress, unlocked: row.unlocked_at !== null }]));
  }

  public get(key: string): AchievementProgress | undefined {
    return this.progress.get(key);
  }

  public has(key: string): boolean {
    return this.progress.has(key);
  }

  public all(): Collection<string, AchievementProgress> {
    return this.progress;
  }

  public async setProgress(key: string, progress: number, unlocked: boolean): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await AchievementDB.save(playerId, key, progress, unlocked);
    this.progress.set(key, { progress, unlocked });
  }
}

/** Battle pets cached from the `pets` table. */
export class PetsRegistry extends LazyPlayerRegistry {
  private entries: Collection<string, PetRecord> = new Collection();

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const rows = await PetDB.listFor(playerId);
    this.entries = new Collection(rows.map((row) => [row.pet_key, row]));
  }

  public list(): PetRecord[] {
    return [...this.entries.values()].sort((a, b) => a.id - b.id);
  }

  public get(petKey: string): PetRecord | undefined {
    return this.entries.get(petKey);
  }

  public async save(petKey: string, level: number, xp: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await PetDB.save(playerId, petKey, level, xp);
    const existing = this.entries.get(petKey);
    const record: PetRecord = existing
      ? { ...existing, level, xp }
      : { id: 0, player_id: playerId, pet_key: petKey, level, xp, updated_at: new Date().toISOString() };
    this.entries.set(petKey, record);
  }
}

/** Silkworm state cached from the `silkworms` table. */
export class SilkwormRegistry extends LazyPlayerRegistry {
  private state: SilkwormState = { fed: 0, silkColor: 0, saddle: 0, leash: 0 };

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const row = await SilkwormDB.get(playerId);
    if (row) {
      this.state = { fed: row.fed, silkColor: row.silk_color, saddle: row.saddle, leash: row.leash };
    }
  }

  public get current(): SilkwormState {
    return this.state;
  }

  public async save(update: Partial<SilkwormState>): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    this.state = { ...this.state, ...update };
    if (playerId <= 0) return;
    await SilkwormDB.save(playerId, {
      fed: this.state.fed,
      silkColor: this.state.silkColor,
      saddle: this.state.saddle,
      leash: this.state.leash,
    });
  }
}

/** Equipped artifacts and upgrade levels cached from the `artifacts` table. */
export class ArtifactRegistry extends LazyPlayerRegistry {
  private equipped: Set<string> = new Set();
  private upgrades: Collection<string, number> = new Collection();

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const rows = await ArtifactDB.listFor(playerId);
    this.equipped = new Set(rows.filter((row) => row.equipped !== 0).map((row) => row.artifact_key));
    this.upgrades = new Collection(rows.map((row) => [row.artifact_key, row.level]));
  }

  public get state(): ArtifactState {
    return { equipped: [...this.equipped], upgrades: Object.fromEntries(this.upgrades) };
  }

  public isEquipped(key: string): boolean {
    return this.equipped.has(key);
  }

  public level(key: string): number {
    return this.upgrades.get(key) ?? 1;
  }

  public async save(key: string, level: number, equipped: boolean): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    this.upgrades.set(key, level);
    if (equipped) this.equipped.add(key);
    else this.equipped.delete(key);
    if (playerId <= 0) return;
    await ArtifactDB.save(playerId, key, level, equipped);
  }
}

/** Faction membership cached from `faction_members`. */
export class FactionRegistry extends LazyPlayerRegistry {
  private faction: number | null = null;

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const member = await FactionDB.memberOf(playerId);
    this.faction = member?.faction_id ?? null;
  }

  public get id(): number | null {
    return this.faction;
  }

  public async join(factionId: number): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await FactionDB.join(playerId, factionId);
    this.faction = factionId;
  }

  public async leave(): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await FactionDB.leave(playerId);
    this.faction = null;
  }
}

/** The player's private notebook page cached from the `notebooks` table. */
export class NotebookRegistry extends LazyPlayerRegistry {
  private content = "";

  constructor(getOwnerId: () => number) {
    super(getOwnerId);
  }

  protected async load(playerId: number): Promise<void> {
    const record = await NotebookDB.get(playerId);
    this.content = record?.content ?? "";
  }

  public get text(): string {
    return this.content;
  }

  public async save(content: string): Promise<void> {
    await this.ensureLoaded();
    const playerId = this.playerId;
    if (playerId <= 0) return;
    await NotebookDB.save(playerId, content);
    this.content = content;
  }
}
