import type { Generated, GeneratedAlways, Insertable, Selectable, Updateable } from "kysely";

/** One direction of a friendship; the reverse row is inserted alongside it. */
export interface FriendTable {
  id: GeneratedAlways<number>;
  player_id: number;
  friend_player_id: number;
  created_at: Generated<string>;
  updated_at: Generated<string>;
  deleted_at: string | null;
}

/** Players whose chat and private messages are hidden from `player_id`. */
export interface IgnoreTable {
  id: GeneratedAlways<number>;
  player_id: number;
  ignored_player_id: number;
  created_at: Generated<string>;
  updated_at: Generated<string>;
  deleted_at: string | null;
}

/** A player report waiting in the moderation inbox. */
export interface ReportTable {
  id: GeneratedAlways<number>;
  reporter_player_id: number;
  target_player_id: number;
  target_name: string;
  reason: string;
  world_name: string;
  resolved_at: string | null;
  resolved_by: number | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

/** Unlocked achievements and their progress counters. */
export interface AchievementTable {
  player_id: number;
  achievement_key: string;
  progress: Generated<number>;
  unlocked_at: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

/** A player's private notebook page. */
export interface NotebookTable {
  player_id: number;
  content: Generated<string>;
  updated_at: Generated<string>;
}

export type FriendRecord = Selectable<FriendTable>;
export type NewFriendRecord = Insertable<FriendTable>;
export type FriendRecordUpdate = Updateable<FriendTable>;

export type IgnoreRecord = Selectable<IgnoreTable>;
export type NewIgnoreRecord = Insertable<IgnoreTable>;
export type IgnoreRecordUpdate = Updateable<IgnoreTable>;

export type ReportRecord = Selectable<ReportTable>;
export type NewReportRecord = Insertable<ReportTable>;
export type ReportRecordUpdate = Updateable<ReportTable>;

export type AchievementRecord = Selectable<AchievementTable>;
export type NewAchievementRecord = Insertable<AchievementTable>;
export type AchievementRecordUpdate = Updateable<AchievementTable>;

export type NotebookRecord = Selectable<NotebookTable>;
export type NewNotebookRecord = Insertable<NotebookTable>;
export type NotebookRecordUpdate = Updateable<NotebookTable>;
