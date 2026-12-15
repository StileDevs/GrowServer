import { logger } from "../../utils/logger";
import { Variant } from "../packets/variants";
import type { Player } from "../player";
import {
  ACHIEVEMENTS,
  ACHIEVEMENTS_BY_ID,
  ACHIEVEMENTS_BY_KEY,
  ACHIEVEMENT_XP_REWARD,
  CLEARED_ACHIEVEMENT_ID,
  type AchievementDefinition,
  type AchievementEventType,
} from "./achievements-data";

/** Computes a 0..100 progress percentage for an achievement. */
export function achievementPercent(progress: number, target: number): number {
  if (target <= 0) return 100;
  return Math.min(100, Math.floor((progress / target) * 100));
}

/** Achievement registry, progress tracking and unlock effects. */
export class AchievementManager {
  public definitions(): AchievementDefinition[] {
    return ACHIEVEMENTS;
  }

  public byId(id: number): AchievementDefinition | undefined {
    return ACHIEVEMENTS_BY_ID.get(id);
  }

  public byKey(key: string): AchievementDefinition | undefined {
    return ACHIEVEMENTS_BY_KEY.get(key);
  }

  /** Progress for one achievement, defaulting to zero. */
  public progressOf(player: Player, def: AchievementDefinition): { progress: number; unlocked: boolean } {
    const record = player.achievements.get(def.key);
    return { progress: Math.min(def.target, record?.progress ?? 0), unlocked: record?.unlocked ?? false };
  }

  public isUnlocked(player: Player, def: AchievementDefinition): boolean {
    return player.achievements.get(def.key)?.unlocked ?? false;
  }

  /** Records a gameplay event and advances or unlocks every matching achievement. */
  public async record(player: Player, event: AchievementEventType, amount = 1): Promise<void> {
    if (player.playerId <= 0 || amount <= 0) return;
    try {
      await player.achievements.ensureLoaded();
      for (const def of ACHIEVEMENTS) {
        if (def.event !== event) continue;
        const current = this.progressOf(player, def);
        if (current.unlocked) continue;
        const progress = Math.min(def.target, current.progress + amount);
        const unlocked = progress >= def.target;
        await player.achievements.setProgress(def.key, progress, unlocked);
        if (unlocked) this.announce(player, def);
      }
    } catch (err) {
      logger.warn({ err, playerId: player.playerId, event }, "failed to record achievement event");
    }
  }

  /** Forces an achievement to a given progress; `-2` unlocks it like the retail admin command. */
  public async setAchievement(player: Player, def: AchievementDefinition, value: number): Promise<void> {
    await player.achievements.ensureLoaded();
    const wasUnlocked = this.isUnlocked(player, def);
    const unlocked = value === -2 || value >= def.target;
    const progress = unlocked ? def.target : Math.max(0, Math.min(def.target - 1, value));
    await player.achievements.setProgress(def.key, progress, unlocked);
    if (unlocked && !wasUnlocked) this.announce(player, def);
  }

  /** Plays the retail achievement announcement: world message, sound and 100 XP prize. */
  public announce(player: Player, def: AchievementDefinition): void {
    const line = `${player.formattedName} \`5earned the achievement "${def.name}"!\`\``;
    const world = player.world;
    if (world) {
      for (const other of world.players) {
        other.variants.sendOnConsoleMessage(line);
        other.sendBuffer(Variant.from("OnTalkBubble", player.netID, line, 0, 0).parse());
        other.variants.sendOnPlayPositioned("audio/achievement.wav", player.netID);
      }
    } else {
      player.variants.sendOnConsoleMessage(`You got the achievement "${def.name}"!`);
    }
    player.addXp(ACHIEVEMENT_XP_REWARD);
  }

  /** Scrolls the achievement list rows in the exact order of the retail dialog. */
  public listRows(player: Player): Array<{ category: number; text: string; progress: string; id: number }> {
    const rows: Array<{ category: number; text: string; progress: string; id: number }> = [];
    for (let category = 0; category < 4; category++) {
      for (const def of ACHIEVEMENTS) {
        if (def.category !== category) continue;
        const { progress, unlocked } = this.progressOf(player, def);
        if (unlocked || progress > 0) {
          const status = def.target < 2 ? "Not achieved!" : `Progress: ${achievementPercent(progress, def.target)}%`;
          rows.push({ category, text: def.name, progress: status, id: 0x7f - category });
        } else {
          rows.push({ category, text: def.name, progress: `Earned for ${def.hint}`, id: def.id });
        }
      }
    }
    return rows;
  }

  /** Unlocked achievements offered as etch buttons on an achievement block. */
  public unlockedFor(player: Player): AchievementDefinition[] {
    return ACHIEVEMENTS.filter((def) => this.isUnlocked(player, def));
  }
}

export const achievementManager = new AchievementManager();
export { CLEARED_ACHIEVEMENT_ID };
