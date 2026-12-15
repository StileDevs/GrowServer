/** Gameplay counters that feed achievement progress. */
export type AchievementEventType = "punch" | "break" | "place" | "splice" | "harvest" | "fish" | "cook" | "surgery" | "trade";

/** One achievement definition from the catalogue. */
export interface AchievementDefinition {
  /** Numeric id sent to the client (0..99). */
  id: number;
  /** Stable database key. */
  key: string;
  name: string;
  /** Hint shown for achievements the player has not started yet. */
  hint: string;
  category: number;
  event: AchievementEventType;
  target: number;
}

export const ACHIEVEMENT_CATEGORIES = 4;
export const CLEARED_ACHIEVEMENT_ID = 0x7f;
export const ACHIEVEMENT_BLOCK_ICON_ID = 982;
export const ACHIEVEMENT_XP_REWARD = 100;

export const ACHIEVEMENTS: AchievementDefinition[] = [
  { id: 0, key: "place_50", name: "Block Builder", hint: "Place 50 blocks", category: 0, event: "place", target: 50 },
  { id: 1, key: "place_500", name: "Master Builder", hint: "Place 500 blocks", category: 0, event: "place", target: 500 },
  { id: 2, key: "break_50", name: "Block Breaker", hint: "Break 50 blocks", category: 0, event: "break", target: 50 },
  { id: 3, key: "break_500", name: "Demolition Expert", hint: "Break 500 blocks", category: 0, event: "break", target: 500 },
  { id: 4, key: "punch_100", name: "Heavy Hitter", hint: "Punch blocks 100 times", category: 0, event: "punch", target: 100 },
  { id: 5, key: "splice_1", name: "Mad Scientist", hint: "Splice two seeds", category: 1, event: "splice", target: 1 },
  { id: 6, key: "splice_25", name: "Gene Splicer", hint: "Splice seeds 25 times", category: 1, event: "splice", target: 25 },
  { id: 7, key: "harvest_10", name: "Green Thumb", hint: "Harvest 10 trees", category: 1, event: "harvest", target: 10 },
  { id: 8, key: "harvest_100", name: "Master Farmer", hint: "Harvest 100 trees", category: 1, event: "harvest", target: 100 },
  { id: 9, key: "fish_1", name: "First Catch", hint: "Catch a fish", category: 2, event: "fish", target: 1 },
  { id: 10, key: "fish_50", name: "Angler", hint: "Catch 50 fish", category: 2, event: "fish", target: 50 },
  { id: 11, key: "cook_1", name: "Home Cooked", hint: "Finish a recipe", category: 2, event: "cook", target: 1 },
  { id: 12, key: "cook_25", name: "Chef", hint: "Finish 25 recipes", category: 2, event: "cook", target: 25 },
  { id: 13, key: "surgery_1", name: "First Operation", hint: "Complete a surgery", category: 2, event: "surgery", target: 1 },
  { id: 14, key: "surgery_25", name: "Miracle Worker", hint: "Complete 25 surgeries", category: 2, event: "surgery", target: 25 },
  { id: 15, key: "trade_1", name: "Trade Rookie", hint: "Complete a trade", category: 3, event: "trade", target: 1 },
  { id: 16, key: "trade_25", name: "Market Trader", hint: "Complete 25 trades", category: 3, event: "trade", target: 25 },
];

import { Collection } from "../../utils/collection";

export const ACHIEVEMENTS_BY_ID: ReadonlyMap<number, AchievementDefinition> = new Collection(ACHIEVEMENTS.map((entry) => [entry.id, entry]));
export const ACHIEVEMENTS_BY_KEY: ReadonlyMap<string, AchievementDefinition> = new Collection(ACHIEVEMENTS.map((entry) => [entry.key, entry]));
