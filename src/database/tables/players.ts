import type { Generated, GeneratedAlways, Insertable, Selectable, Updateable } from "kysely";

export interface PlayerTable {
  id: GeneratedAlways<number>;
  mac: string | null;
  ip: Generated<string>;
  name: Generated<string>;
  display_name: Generated<string>;
  email: string | null;
  email_verified: Generated<number>;
  password: Generated<string | null>;
  last_seen_time: string | null;
  rid: Generated<Uint8Array>;
  platform_type: Generated<number>;
  gid: Generated<Uint8Array>;
  inventory: Uint8Array | null;
  role_id: number | null;
  vid: Generated<Uint8Array>;
  hash: Generated<number>;
  sid: Generated<Uint8Array>;
  skin_color: Generated<number>;
  gems: Generated<number>;
  level: Generated<number>;
  xp: Generated<number>;
  /** Seconds spent online, shown in the profile. */
  playtime: Generated<number>;
  /** JSON list of active timed play mods. */
  play_mods: string | null;
  /** JSON blob of the quest systems (daily delivery, personal points, role levels, surgery skill). */
  quest_data: string | null;
  /** World the player warps to with /home, null when unset. */
  home_world: Generated<string | null>;
  /** Bitmask of the player's persisted social settings. */
  settings_flags: Generated<number>;
  /** ISO timestamp until which the player is muted, null when not muted. */
  muted_until: string | null;
  /** ISO timestamp until which the player is banned, null when not banned. */
  banned_until: string | null;
  /** Private moderator note shown in the punish dialog. */
  moderation_note: string | null;
  /** Selected profile title shown to other players. */
  title: string | null;
  /** JSON list of unlocked Growmoji keys. */
  growmojis: string | null;
  created_at: Generated<string>;
  updated_at: Generated<string>;
  deleted_at: string | null;
}

export type PlayerRecord = Selectable<PlayerTable>;
export type NewPlayerRecord = Insertable<PlayerTable>;
export type PlayerRecordUpdate = Updateable<PlayerTable>;
