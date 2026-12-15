import type { Generated, GeneratedAlways, Insertable, Selectable, Updateable } from "kysely";

export interface MailTable {
  id: GeneratedAlways<number>;
  sender_id: number;
  sender_name: string;
  recipient_id: number;
  recipient_name: string;
  subject: string;
  body: string;
  item_id: number;
  item_count: number;
  read_at: string | null;
  expires_at: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface FactionTable {
  id: GeneratedAlways<number>;
  name: string;
  description: string;
  color: string;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface FactionMemberTable {
  id: GeneratedAlways<number>;
  faction_id: number;
  player_id: number;
  role_id: Generated<number>;
  joined_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface FactionScoreTable {
  id: GeneratedAlways<number>;
  faction_id: number;
  world_name: string;
  points: number;
  created_at: Generated<string>;
}

export interface BalloonScoreTable {
  id: GeneratedAlways<number>;
  world_name: string;
  player_id: number;
  player_name: string;
  points: number;
  updated_at: Generated<string>;
}

export interface OrderTable {
  id: GeneratedAlways<number>;
  player_id: number;
  product_id: string;
  price_cents: number;
  currency: string;
  status: Generated<string>;
  receipt: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface WorldRatingTable {
  id: GeneratedAlways<number>;
  world_name: string;
  player_id: number;
  rating: number;
  comment: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface VotwEntryTable {
  id: GeneratedAlways<number>;
  world_name: string;
  player_id: number;
  week_key: string;
  votes: Generated<number>;
  created_at: Generated<string>;
  updated_at: Generated<string>;
}

export interface PetTable {
  id: GeneratedAlways<number>;
  player_id: number;
  pet_key: string;
  level: Generated<number>;
  xp: Generated<number>;
  updated_at: Generated<string>;
}

export interface SilkwormTable {
  player_id: number;
  fed: Generated<number>;
  silk_color: Generated<number>;
  saddle: Generated<number>;
  leash: Generated<number>;
  updated_at: Generated<string>;
}

export interface ArtifactTable {
  id: GeneratedAlways<number>;
  player_id: number;
  artifact_key: string;
  level: Generated<number>;
  equipped: Generated<number>;
  updated_at: Generated<string>;
}

export interface NoteTable {
  id: GeneratedAlways<number>;
  player_id: number;
  author_id: number;
  content: string;
  created_at: Generated<string>;
}

export type MailRecord = Selectable<MailTable>;
export type NewMailRecord = Insertable<MailTable>;
export type MailRecordUpdate = Updateable<MailTable>;

export type FactionRecord = Selectable<FactionTable>;
export type NewFactionRecord = Insertable<FactionTable>;
export type FactionRecordUpdate = Updateable<FactionTable>;

export type FactionMemberRecord = Selectable<FactionMemberTable>;
export type NewFactionMemberRecord = Insertable<FactionMemberTable>;
export type FactionMemberRecordUpdate = Updateable<FactionMemberTable>;

export type FactionScoreRecord = Selectable<FactionScoreTable>;
export type BalloonScoreRecord = Selectable<BalloonScoreTable>;
export type OrderRecord = Selectable<OrderTable>;
export type NewOrderRecord = Insertable<OrderTable>;
export type OrderRecordUpdate = Updateable<OrderTable>;

export type WorldRatingRecord = Selectable<WorldRatingTable>;
export type NewWorldRatingRecord = Insertable<WorldRatingTable>;
export type WorldRatingRecordUpdate = Updateable<WorldRatingTable>;

export type VotwEntryRecord = Selectable<VotwEntryTable>;
export type PetRecord = Selectable<PetTable>;
export type SilkwormRecord = Selectable<SilkwormTable>;
export type ArtifactRecord = Selectable<ArtifactTable>;
export type NoteRecord = Selectable<NoteTable>;
