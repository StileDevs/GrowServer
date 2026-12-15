import { Variant } from "../packets/variants";
import { logger } from "../../utils/logger";
import type { Player } from "../player";
import { getBaseItem, getItem } from "../item/item-utils";
import { items } from "../item/item-info";
import {
  CRAZY_JIM_GOALS,
  DAILY_BONUS_DEFS,
  EPIC_QUEST_TEXTS,
  WEEKLY_GOAL_SETS,
  dailyQuestInfo,
  describeCrazyJimGoal,
  getCrazyJimWeeklyGoal,
  libcRandom,
  weeklyPeriod,
  type CrazyJimGoal,
  type TelephoneItemInfo,
} from "../world/telephone-data";
import { MALADY_MOD_FORCING, ROLE_LEVELUP_GEMS, ROLE_ORDER, ROLES, roleXpRequirement, type RoleId } from "./constants";

const GROW_TOKEN_ID = 0x5ce;
const DAILY_BONUS_ANNIVERSARY_ITEM = 0x1118;
const DAILY_BONUS_ANNIVERSARY_BUBBLE =
  "`5Anniversary Bonus: Celebrate our 4th Anniversary with a IIII Block for every Daily Bonus you complete!``";

/** Ring quest table (`gRingQuest`); entries are matched by type only. */
const RING_QUESTS: readonly { type: number }[] = [];
/** Legendary quest table (`gQuests`), each with steps ordered by type and required amount. */
const LEGENDARY_QUESTS: readonly { steps: readonly { type: number; amount: number }[] }[] = [];

function isLifeGoalSentinel(type: number, amount: number): boolean {
  return type >= 3 && type <= 5 && amount === 999;
}

function crossedPercentBucket(oldProgress: number, newProgress: number, need: number): boolean {
  if (need <= 0) return false;
  const oldPct = Math.floor((oldProgress * 100) / need);
  if (oldPct >= 90) return false;
  const newPct = Math.floor((newProgress * 100) / need);
  return newPct >= (Math.floor(oldPct / 10) + 1) * 10;
}

function getItemName(itemId: number): string {
  return getItem(itemId)?.name ?? "item";
}

function getBaseItemName(itemId: number): string {
  const id = getBaseItem(itemId);
  return getItem(id)?.name ?? getItem(itemId)?.name ?? "item";
}

/** Item lookup adapter for the deterministic telephone quest helpers. */
export const telephoneItemInfo: TelephoneItemInfo = {
  name: (itemId) => getItemName(itemId),
  baseName: (itemId) => getBaseItemName(itemId),
  rarity: (itemId) => getItem(itemId)?.rarity ?? 0,
  flags: (itemId) => getItem(itemId)?.flags ?? 0,
  valid: (itemId) => getItem(itemId) !== undefined,
  count: () => items?.meta?.itemCount ?? 0,
};

/** Today's official Crazy Jim daily quest. */
export function getDailyQuestInfo(now = new Date()): { itemA: number; itemB: number; count: number } {
  return dailyQuestInfo(telephoneItemInfo, getBaseItem, now);
}

/** Persisted role quest state: xp, level and claimed milestone levels. */
export interface RoleState {
  xp: number;
  lvl: number;
  /** Milestone levels (5, 10, ...) whose reward was already claimed. */
  claimed: number[];
}

/** The whole persisted quest blob stored in `players.quest_data`. */
export interface QuestState {
  v: number;
  /** Day (yyyymmdd) the Crazy Jim delivery was last completed. */
  dd: number;
  /** Per-role xp, level and claimed milestones. */
  roles: Record<RoleId, RoleState>;
  /** Surgery skill 0..100, raises the tool roll chance. */
  surgerySkill: number;
  /** Successful surgeries on real patients. */
  surgeryDone: number;
  /** Daily Crazy Jim bonus (day stamp yyyymmdd), 0 when not yet claimed. */
  dailyBonusDay?: number;
  /** AchievementManager extra stats keyed by numeric stat id. */
  extraStats?: Record<string, number>;
}

/** Transient state of a patient lying in a hospital bed. */
export interface PatientState {
  /** Whether the player is currently lying in a hospital bed. */
  lying: boolean;
  /** Malady rolled for them, -1 when not assigned yet. */
  malady: number;
  /** Bed tile they are lying in. */
  bedX: number;
  bedY: number;
}

/** Transient surgery session of the surgeon (all vitals live here). */
export interface SurgerySession {
  /** Malady id (0-30) being treated. */
  malady: number;
  /** Database player id of the patient, 0 for robot surgery. */
  patientId: number;
  /** Patient name for messages. */
  patientName: string;
  /** Colored patient name for dialogs. */
  patientDisplay: string;
  /** World the surgery started in. */
  worldName: string;
  /** Diagnosis state. */
  sounded: boolean;
  labworked: boolean;
  fixed: boolean;
  fixable: boolean;
  flu: boolean;
  /** Vitals. */
  pulse: number;
  site: number;
  sleep: number;
  dirt: number;
  broken: number;
  shattered: number;
  incisions: number;
  bleeding: number;
  incneeded: number;
  heart: number;
  temp: number;
  fever: number;
  /** Malady texts. */
  pretext: string;
  fixtext: string;
  postext: string;
  scantext: string;
  surgeryName: string;
  /** Last tool result line, may contain a raw dialog fragment (reference quirk). */
  tooltext: string;
  /** "" while ongoing, "success" when cured, failure text otherwise. */
  endtext: string;
  /** Result of the last skill roll. */
  s: boolean;
  /** Whether antibiotics were applied while the fever was negative. */
  antibs: boolean;
}

function defaultRole(): RoleState {
  return { xp: 0, lvl: 1, claimed: [] };
}

function defaultState(): QuestState {
  const roles = {} as Record<RoleId, RoleState>;
  for (const id of ROLE_ORDER) roles[id] = defaultRole();
  return { v: 1, dd: 0, roles, surgerySkill: 0, surgeryDone: 0, dailyBonusDay: 0, extraStats: {} };
}

/** Today as a yyyymmdd integer, the identity of a "daily" quest. */
export function todayNumber(): number {
  const now = new Date();
  return now.getFullYear() * 10000 + (now.getMonth() + 1) * 100 + now.getDate();
}

/** Whether today is Sunday (reduced malpractice, rarer surgery loot). */
export function isSunday(): boolean {
  return new Date().getDay() === 0;
}

/**
 * Quest state of one player: the persisted blob (daily delivery, role
 * levels, surgery skill). Transient patient and surgery sessions live
 * directly on the Player class.
 */
export class QuestController {
  private state: QuestState = defaultState();

  constructor(private player: Player) {}

  /** Restores the persisted blob; invalid data keeps the defaults. */
  public load(raw: string | null | undefined): void {
    this.state = defaultState();
    if (!raw) return;
    try {
      const parsed = JSON.parse(raw) as Partial<QuestState>;
      if (typeof parsed.dd === "number") this.state.dd = parsed.dd;
      if (typeof parsed.surgerySkill === "number") this.state.surgerySkill = Math.min(Math.max(0, Math.floor(parsed.surgerySkill)), 100);
      if (typeof parsed.dailyBonusDay === "number") this.state.dailyBonusDay = Math.max(0, Math.floor(parsed.dailyBonusDay));
      if (parsed.extraStats && typeof parsed.extraStats === "object") {
        for (const [key, value] of Object.entries(parsed.extraStats)) {
          if (typeof value === "number" && Number.isFinite(value)) this.state.extraStats![key] = value >>> 0;
        }
      }
      if (typeof parsed.surgeryDone === "number") this.state.surgeryDone = Math.max(0, Math.floor(parsed.surgeryDone));
      if (parsed.roles && typeof parsed.roles === "object") {
        for (const id of ROLE_ORDER) {
          const role = parsed.roles[id];
          if (!role || typeof role !== "object") continue;
          const current = this.state.roles[id];
          if (typeof role.xp === "number") current.xp = Math.max(0, Math.floor(role.xp));
          if (typeof role.lvl === "number") current.lvl = Math.max(1, Math.floor(role.lvl));
          if (Array.isArray(role.claimed)) current.claimed = role.claimed.filter((level) => Number.isInteger(level) && level > 0);
        }
      }
    } catch {
      // a broken blob only loses the quest progress
    }
  }

  /** The persisted blob, null when everything is still default. */
  public serialize(): string | null {
    const fresh = defaultState();
    if (JSON.stringify(this.state) === JSON.stringify(fresh)) return null;
    return JSON.stringify(this.state);
  }

  /** Day (yyyymmdd) the Crazy Jim delivery was last completed. */
  public get lastDeliveryDay(): number {
    return this.state.dd;
  }

  /** AchievementManager::GetExtraStat. */
  public getExtraStat(id: number, fallback = 0): number {
    const value = this.state.extraStats?.[String(id)];
    return value === undefined ? fallback : value;
  }

  /** AchievementManager::SetExtraStat. */
  public setExtraStat(id: number, value: number): void {
    if (!this.state.extraStats) this.state.extraStats = {};
    this.state.extraStats[String(id)] = value >>> 0;
    this.player.scheduleInventorySave();
  }

  /** AchievementManager::ModAwesomeness; low 7 bits of extra stat 0x86. */
  public modAwesomeness(amount: number): number {
    const current = this.getExtraStat(0x86, 0);
    const high = current & ~0x7f;
    const pct = Math.min(100, Math.max(0, (current & 0x7f) + amount));
    this.setExtraStat(0x86, (high | pct) >>> 0);
    return this.getExtraStat(0x86, 0);
  }

  /** GetEpicQuestCredit: bit mask stored in extra stat 0x85. */
  public grantEpicQuestCredit(questId: number, announce = false): void {
    if (questId < 1 || questId > 32) return;
    const bit = (1 << (questId - 1)) >>> 0;
    const mask = this.getExtraStat(0x85, 0);
    if (((mask & bit) >>> 0) !== 0) return;
    const text = EPIC_QUEST_TEXTS[questId] ?? "";
    if (announce) {
      this.player.variants.sendOnAddNotification("interface/large/epic.rttex", `COMPLETED: ${text}`, "audio/achievement.wav");
      const world = this.player.world;
      if (world) {
        world.broadcastVariant(
          Variant.from("OnConsoleMessage", `${this.player.formattedName} just completed the \`9Epic Quest\`\` ${text}!!`),
        );
      }
    }
    logger.info({ player: `${this.player.displayName} (${this.player.playerId})`, questId, text }, "epic quest completed");
    this.setExtraStat(0x85, ((mask | bit) >>> 0));
  }

  /**
   * EarnDailyBonus: completes a daily bonus once its awesomeness and extra
   * stat 0x66 thresholds are met and the bit in extra stat 0x8a is unset.
   * @returns true when the bonus was granted or was already eligible.
   */
  public earnDailyBonus(type: number): boolean {
    if (type < 0 || type > 0xc) return false;
    const def = DAILY_BONUS_DEFS[type];
    if (!def) return false;
    const threshold = type * 5 + 5;
    if ((this.getExtraStat(0x86, 0) & 0x7f) < threshold) return false;
    if (this.getExtraStat(0x66, 0) < threshold) return false;
    const oldMask = this.getExtraStat(0x8a, 0);
    if ((oldMask & def.flag) !== 0) return false;
    this.setExtraStat(0x8a, ((oldMask | def.flag) >>> 0));

    this.player.variants.sendOnConsoleMessage(`\`8Daily ${def.name} Complete!\`\``);
    const world = this.player.world;
    if (world) {
      world.broadcastVariant(Variant.from("OnParticleEffect", 0xc6, [this.player.state.x, this.player.state.y]));
    }

    // ActiveHoliday() == 0xa gates the anniversary drop; this server has no
    // holiday clock so the branch stays off, mirroring active_holiday = 0.
    const activeHoliday: number = 0;
    if (activeHoliday === 0xa) {
      if (this.player.inventory.canAddItem(DAILY_BONUS_ANNIVERSARY_ITEM, 1)) {
        this.player.addItemInven(DAILY_BONUS_ANNIVERSARY_ITEM, 1);
      } else if (world) {
        world.drop(this.player, this.player.state.x, this.player.state.y, DAILY_BONUS_ANNIVERSARY_ITEM, 1, { tree: true });
      } else {
        logger.info(
          { player: `${this.player.displayName} (${this.player.playerId})` },
          "couldn't give player their iiii block",
        );
      }
      this.player.variants.sendOnConsoleMessage(DAILY_BONUS_ANNIVERSARY_BUBBLE);
    }

    logger.info({ player: `${this.player.displayName} (${this.player.playerId})`, type }, "daily bonus completed");

    let oldCount = 0;
    for (let bit = 0; bit < 12; bit++) {
      if ((oldMask & (1 << bit)) !== 0) oldCount++;
    }
    if (oldCount === 11) {
      const mega = this.earnDailyBonus(12);
      if (!mega) return true;
      if (this.player.inventory.canAddItem(GROW_TOKEN_ID, 2)) {
        this.player.variants.sendOnConsoleMessage("`8Ultimate Bonus:`` `22 Growtokens!!``");
        this.player.addItemInven(GROW_TOKEN_ID, 2);
        this.earnQuestProgress(6, 2);
        logger.info({ player: `${this.player.displayName} (${this.player.playerId})` }, "ultibonus 2 growtoken");
      } else if (this.player.inventory.canAddItem(GROW_TOKEN_ID, 1)) {
        this.player.variants.sendOnConsoleMessage(
          "`8Ultimate Bonus:`` `22 Growtokens!!`` But only room for one, sorry!",
        );
        this.player.addItemInven(GROW_TOKEN_ID, 1);
        this.earnQuestProgress(6, 1);
        logger.info({ player: `${this.player.displayName} (${this.player.playerId})` }, "ultibonus 1 growtoken");
      } else {
        this.player.variants.sendOnConsoleMessage("`8Ultimate Bonus:`` `4No room for 2 bonus Growtokens! Sorry!``");
        logger.info({ player: `${this.player.displayName} (${this.player.playerId})` }, "ultibonus 0 growtokens");
      }
    }
    return true;
  }

  /** CrazyJimGainProgress raw update shared by life and biweekly goals. */
  private applyGoalProgress(statId: number, raw: number, amount: number): number {
    const oldProgress = raw >>> 13;
    let newProgress = oldProgress + amount;
    if (amount < 0 && -amount > oldProgress) newProgress = 0;
    this.setExtraStat(statId, ((newProgress * 0x2000) | (raw & 0x1fff)) >>> 0);
    return this.getExtraStat(statId, 0) >>> 13;
  }

  /** EarnCrazyJimProgress: life goal progress for slots 0..2. */
  public earnCrazyJimProgress(type: number, amount: number): void {
    if (isLifeGoalSentinel(type, amount)) return;
    for (let slot = 0; slot < 3; slot++) {
      const statId = 0x87 + slot;
      const raw = this.getExtraStat(statId, 0);
      const index = raw & 0x1fff;
      if (index <= 1) continue;
      const goal =
        index < CRAZY_JIM_GOALS.length ? CRAZY_JIM_GOALS[index] : CRAZY_JIM_GOALS[0];
      if (!goal || goal.type !== type) continue;
      const oldProgress = raw >>> 13;
      if (!(oldProgress < goal.value)) continue;
      const newProgress = this.applyGoalProgress(statId, raw, amount);
      if (newProgress < goal.value) {
        if (crossedPercentBucket(oldProgress, newProgress, goal.value)) {
          const desc = describeCrazyJimGoal(goal, getBaseItemName);
          const pct = Math.floor((newProgress * 100) / goal.value);
          this.player.variants.sendOnConsoleMessage(`\`9Life Goal "\`2${desc}\`\`" is ${pct}% complete!\`\``);
        }
      } else {
        const desc = describeCrazyJimGoal(goal, getBaseItemName);
        this.player.sendTextBubble(`\`9Life Goal "\`2${desc}\`\`" is complete! Go call Crazy Jim!\`\``, false);
      }
    }
  }

  /** EarnCrazyJimWeeklyProgress: biweekly goal progress for slots 0..2. */
  public earnCrazyJimWeeklyProgress(type: number, amount: number): void {
    const period = weeklyPeriod(Math.floor(Date.now() / 1000), false);
    if (period !== this.getExtraStat(0x8f, 0)) return;
    if (isLifeGoalSentinel(type, amount)) return;
    for (let slot = 0; slot < 3; slot++) {
      const statId = 0x94 + slot;
      const raw = this.getExtraStat(statId, 0);
      const index = raw & 0x1fff;
      if (index === 0) continue;
      const goal = getCrazyJimWeeklyGoal(index, slot);
      if (goal.type !== type) continue;
      const oldProgress = raw >>> 13;
      if (!(oldProgress < goal.value)) continue;
      const newProgress = this.applyGoalProgress(statId, raw, amount);
      if (newProgress < goal.value) {
        if (crossedPercentBucket(oldProgress, newProgress, goal.value)) {
          const desc = describeCrazyJimGoal(goal, getBaseItemName);
          const pct = Math.floor((newProgress * 100) / goal.value);
          this.player.variants.sendOnConsoleMessage(`\`9Biweekly Goal "\`2${desc}\`\`" is ${pct}% complete!\`\``);
        }
      } else {
        const desc = describeCrazyJimGoal(goal, getBaseItemName);
        this.player.sendTextBubble(`\`9Biweekly Goal "\`2${desc}\`\`" is complete! Go call Crazy Jim!\`\``, false);
      }
    }
  }

  /** EarnQuestProgress: ring quest, Crazy Jim and legendary quest routing. */
  public earnQuestProgress(type: number, amount: number, profile?: unknown): void {
    void profile;
    if (isLifeGoalSentinel(type, amount)) {
      this.earnCrazyJimProgress(type, amount);
      this.earnCrazyJimWeeklyProgress(type, amount);
      return;
    }

    const ringIndex = Math.floor(this.getExtraStat(0x6f, 0) / 100);
    const ringRaw = this.getExtraStat(0x70, 0);
    const ringQuest = ringIndex >= 0 ? RING_QUESTS[ringIndex] : undefined;
    if (ringRaw !== 0 && ringQuest && ringQuest.type === type) {
      const task = ringRaw % 20000;
      let progress = this.getExtraStat(0x71, 0);
      if (progress < task) {
        progress += amount;
        if (progress >= task) {
          progress = task;
          this.player.sendTextBubble("`9Ring Quest task complete! Go tell the Ringmaster!``", false);
        }
        this.setExtraStat(0x71, progress >>> 0);
      }
    }

    this.earnCrazyJimProgress(type, amount);
    this.earnCrazyJimWeeklyProgress(type, amount);

    const legendaryRaw = this.getExtraStat(0x6c, 0);
    const legendaryIndex = Math.floor(legendaryRaw / 0x14);
    const stepIndex = legendaryRaw % 0x14;
    if (legendaryIndex !== 0) {
      const quest = LEGENDARY_QUESTS[legendaryIndex - 1];
      const step = quest?.steps[stepIndex];
      if (quest && step && step.type === type) {
        const need = step.amount;
        let progress = this.getExtraStat(0x6d, 0);
        if (progress < need) {
          progress += amount;
          if (progress >= need) {
            progress = need;
            this.player.sendTextBubble("`9Legendary Quest step complete! I'm off to see a Wizard!``", false);
          }
          this.setExtraStat(0x6d, progress >>> 0);
        }
      }
    }
  }

  /** LoadUpCrazyJimGoalsForPlayer: rolls missing or invalid life goals. */
  public loadUpCrazyJimGoals(): void {
    for (let slot = 0; slot < 3; slot++) {
      const index = this.getExtraStat(0x87 + slot, 0) & 0x1fff;
      if (CRAZY_JIM_GOALS.length <= index || index < 2) {
        this.selectCrazyJimGoal(slot);
      }
    }
  }

  /** SelectCrazyJimGoalForPlayer. */
  public selectCrazyJimGoal(slot: number): number {
    const awe = this.getExtraStat(0x86, 0) & 0x7f;
    const indices = [0, 1, 2].map((s) => this.getExtraStat(0x87 + s, 0) & 0x1fff);
    indices[slot] = 0xffffffff;
    for (let i = 0; i < 3; i++) {
      if (indices[i]! < 0 || indices[i]! >= CRAZY_JIM_GOALS.length) indices[i] = 0;
    }
    for (let attempt = 0; attempt < 100000; attempt++) {
      const index = libcRandom.randomRange(2, CRAZY_JIM_GOALS.length);
      const goal = CRAZY_JIM_GOALS[index];
      if (!goal || goal.min > awe || awe > goal.max) continue;
      const otherTypes = [0, 1, 2]
        .filter((s) => s !== slot)
        .map((s) => CRAZY_JIM_GOALS[indices[s]!]?.type);
      if (otherTypes.includes(goal.type)) continue;
      this.setExtraStat(0x87 + slot, index >>> 0);
      return index;
    }
    this.setExtraStat(0x87 + slot, 1);
    return 1;
  }

  /** LoadUpCrazyJimWeeklyGoalsForPlayer. */
  public loadUpCrazyJimWeeklyGoals(): void {
    for (let slot = 0; slot < 3; slot++) {
      const statId = 0x94 + slot;
      const length = WEEKLY_GOAL_SETS[slot]?.length ?? 0;
      if (length === 0) continue;
      const index = this.getExtraStat(statId, 0) & 0x1fff;
      // slot 2 keeps an index equal to the set length (resolves to base goal 0)
      if (slot === 2 ? index <= length && index !== 0 : index < length && index !== 0) continue;
      const picked = libcRandom.randomRange(1, length);
      this.setExtraStat(statId, picked >>> 0);
    }
  }

  /** Marks the Crazy Jim delivery as completed today. */
  public markDailyDelivered(): void {
    this.state.dd = todayNumber();
    this.player.scheduleInventorySave();
  }

  /** Surgeon skill 0..100, part of the surgery tool roll. */
  public get surgerySkill(): number {
    return this.state.surgerySkill;
  }

  public set surgerySkill(value: number) {
    this.state.surgerySkill = Math.min(100, Math.max(0, Math.floor(value)));
    this.player.scheduleInventorySave();
  }

  /** Completed surgeries on real patients. */
  public get surgeryDone(): number {
    return this.state.surgeryDone;
  }

  public incrementSurgeryDone(): void {
    this.state.surgeryDone++;
    this.player.scheduleInventorySave();
  }

  /** Role state of one role. */
  public role(id: RoleId): RoleState {
    return this.state.roles[id];
  }

  /**
   * Grants role xp and handles level ups: +500 gems, a talk bubble, a
   * console line and the level-up particle, like the reference servers.
   */
  public addRoleXp(id: RoleId, amount: number): void {
    if (amount <= 0) return;
    const role = this.state.roles[id];
    role.xp += amount;

    let required = roleXpRequirement(role.lvl, id);
    while (role.xp >= required && role.lvl < 10) {
      role.xp -= required;
      role.lvl++;
      required = roleXpRequirement(role.lvl, id);
      this.announceRoleLevel(id);
    }
    this.player.scheduleInventorySave();
  }

  /** Marks a milestone level as claimed. */
  public claimMilestone(id: RoleId, level: number): void {
    const role = this.state.roles[id];
    if (!role.claimed.includes(level)) role.claimed.push(level);
    this.player.scheduleInventorySave();
  }

  /** Malady play mods force the malady of the next surgery (v8 form_state). */
  public forcedMalady(mods: Iterable<string>): number {
    for (const mod of mods) {
      const forced = MALADY_MOD_FORCING[mod];
      if (forced !== undefined) return forced;
    }
    return -1;
  }

  private announceRoleLevel(id: RoleId): void {
    const def = ROLES[id];
    const level = this.state.roles[id].lvl;
    const message = `${this.player.formattedName} ${def.name} is now level ${level}!`;
    const world = this.player.world;
    if (world) {
      world.broadcastVariant(Variant.from("OnParticleEffect", 46, [this.player.state.x + 10, this.player.state.y + 16]));
      world.broadcastVariant(Variant.from("OnTalkBubble", this.player.netID, message, 0, 0));
      world.broadcastVariant(Variant.from("OnConsoleMessage", message));
    } else {
      this.player.variants.sendOnConsoleMessage(message);
    }
    this.player.addGems(ROLE_LEVELUP_GEMS);
  }
}
