import type { Migration } from "kysely/migration";
import * as m20260831_01_init_schema from "./20260831_01_init_schema";
import * as m20260905_02_better_auth_schema from "./20260905_02_better_auth_schema";
import * as m20261108_03_player_stats from "./20261108_03_player_stats";
import * as m20261108_04_home_world from "./20261108_04_home_world";
import * as m20261108_05_quest_data from "./20261108_05_quest_data";
import * as m20261214_06_social from "./20261214_06_social";
import * as m20261214_07_achievements from "./20261214_07_achievements";
import * as m20261214_08_player_settings from "./20261214_08_player_settings";
import * as m20261214_09_player_moderation from "./20261214_09_player_moderation";
import * as m20261214_10_player_profile from "./20261214_10_player_profile";
import * as m20261214_11_phase3_schema from "./20261214_11_phase3_schema";

/**
 * Static registry of all migrations bundled with the application.
 */
export const migrations: Record<string, Migration> = {
  "20260831_01_init_schema": m20260831_01_init_schema,
  "20260905_02_better_auth_schema": m20260905_02_better_auth_schema,
  "20261108_03_player_stats": m20261108_03_player_stats,
  "20261108_04_home_world": m20261108_04_home_world,
  "20261108_05_quest_data": m20261108_05_quest_data,
  "20261214_06_social": m20261214_06_social,
  "20261214_07_achievements": m20261214_07_achievements,
  "20261214_08_player_settings": m20261214_08_player_settings,
  "20261214_09_player_moderation": m20261214_09_player_moderation,
  "20261214_10_player_profile": m20261214_10_player_profile,
  "20261214_11_phase3_schema": m20261214_11_phase3_schema,
};
