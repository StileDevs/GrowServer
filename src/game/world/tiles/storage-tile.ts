import type { ItemDefinition } from "grow-items";
import { logger } from "../../../utils/logger";
import { getBaseItem, getItem } from "../../item/item-utils";
import { items } from "../../item/item-info";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, BlockFlags, ITEM_ID, TileFlags } from "../constants";

const LOCKE_MYSTERY_BOX_ID = 2478;
const GOLDEN_TREASURE_HOARD_ID = 3604;
const TOPAZ_BLOCK_ID = 3606;
const DEEP_IRON_ID = 3608;
const DEEP_IRON_ORE_ID = 3610;

/** Loot tables for Locke's Mystery Box and Golden Treasure Hoard. */
const LOCKE_MYSTERY_BOX_LOOT: ReadonlyArray<readonly [itemId: number, weight: number]> = [
  [2472, 10],
  [2470, 10],
  [2474, 10],
  [2466, 10],
  [2468, 10],
  [2, 500],
  [3758, 10],
];

const TREASURE_HOARD_LOOT: ReadonlyArray<readonly [itemId: number, weight: number]> = [
  [ITEM_ID.GEMS, 200],
  [3574, 200],
  [828, 200],
  [GOLDEN_TREASURE_HOARD_ID, 100],
  [3582, 100],
  [262, 100],
  [826, 100],
  [2812, 100],
  [TOPAZ_BLOCK_ID, 100],
  [2002, 1],
];

/** Item IDs excluded from random item rolls even though their metadata looks usable. */
const INVALID_RANDOM_ITEMS: ReadonlySet<number> = new Set([0, 1, 6, 7, 8, 9, 18, 19, 32, 33, 112, 113, 227, 244, 245, 395, 397, 610, 980, 2724, 2725, 3760, 3761, 4454, 4455, 4490, 4491, 5032, 5033, 5034, 5035, 5036, 5037, 5038, 5039, 5040, 5041, 5042, 5043, 5044, 5045]);

/** Recipe ingredients excluded from random item rolls. */
const EXCLUDED_RECIPE_IDS: ReadonlySet<number> = new Set([611, 2035, 2037, 4455]);

/** Whether an item has two recipe ingredients set. */
function hasRecipeIngredients(item: ItemDefinition | undefined): boolean {
  const recipe = item?.recipe;
  return (recipe?.[0] ?? 0) !== 0 && (recipe?.[1] ?? 0) !== 0;
}

/** Whether either recipe ingredient is excluded from random rolls. */
function hasExcludedRecipe(item: ItemDefinition | undefined): boolean {
  const recipe = item?.recipe;
  return EXCLUDED_RECIPE_IDS.has(recipe?.[0] ?? 0) || EXCLUDED_RECIPE_IDS.has(recipe?.[1] ?? 0);
}

/** Random integer in [0, max - 1], or 0 when max is 0. */
function random(max: number): number {
  return max === 0 ? 0 : Math.floor(Math.random() * max);
}

/** Random integer in [min, max - 1]; equal bounds return min. */
function randomRange(min: number, max: number): number {
  return min === max ? min : Math.floor(Math.random() * (max - min)) + min;
}

/** Picks an item ID from a weighted loot table. */
function pickWeighted(table: ReadonlyArray<readonly [itemId: number, weight: number]>): number {
  const total = table.reduce((sum, [, weight]) => sum + weight, 0);
  let roll = Math.floor(Math.random() * total);
  for (const [itemId, weight] of table) {
    if (roll < weight) return itemId;
    roll -= weight;
  }
  return table[table.length - 1]![0];
}

/**
 * Applies the valid-item rules for random item rolls. For seeds the flag
 * checks apply to the base block and the seed's own recipe; for blocks they
 * apply to the block itself while its seed must carry a valid recipe.
 */
function isValidRandomItem(id: number): boolean {
  if (INVALID_RANDOM_ITEMS.has(id) || (id >= 4160 && id <= 4165)) return false;

  const item = getItem(id);
  if (!item) return false;
  if ((item.rarity ?? 0) === 999) return false;

  let checked = item;
  if (item.type === ActionTypes.SEED) {
    const base = getItem(id - 1);
    if (!base) return false;
    if (base.type === ActionTypes.CLOTHES || base.type === ActionTypes.ANCES) return false;
    if (((base.flags ?? 0) & BlockFlags.SEEDLESS) !== 0) return false;
    if (hasExcludedRecipe(item)) return false;
    checked = base;
  } else {
    const seed = getItem(id + 1);
    if (!hasRecipeIngredients(seed) || hasExcludedRecipe(seed)) return false;
  }

  const flags = checked.flags ?? 0;
  if ((flags & BlockFlags.HOLIDAY) !== 0) return false;
  if (hasExcludedRecipe(checked)) return false;
  if ((flags & BlockFlags.BETA) !== 0) return false;
  if ((flags & BlockFlags.MOD) !== 0) return false;

  return true;
}

/**
 * Picks any valid item with rarity 1..70 whose parity is even or which is
 * the base item of its family.
 */
function pickRandomItem(minRarity: number, maxRarity: number): number {
  const pool: number[] = [];
  for (const item of items.meta.items.values()) {
    const id = item.id ?? 0;
    const rarity = item.rarity ?? 0;
    if (rarity < minRarity || rarity > maxRarity) continue;
    if (!isValidRandomItem(id)) continue;
    if ((id & 1) !== 0 && id !== getBaseItem(id)) continue;
    pool.push(id);
  }
  if (pool.length === 0) return -1;
  return pool[random(pool.length)]!;
}

/**
 * Chests (Treasure Chest, Refrigerator, Giant Clam, Booty Chest, ...).
 * They have no tile extra data: their contents are ordinary dropped objects
 * lying on the tile, and the OPEN flag is the open/closed state. A closed
 * chest is collidable; an open chest is not, so items can be dropped and
 * picked up. Punching toggles the state and also damages the chest.
 */
export class ChestTile extends Tile {
  public override async onPunch(player: Player): Promise<boolean> {
    const punched = await super.onPunch(player);
    if (!punched) return false;
    // a broken chest has already cleared its flags
    if (this.data.fg === 0) return true;

    this.data.flags ^= TileFlags.OPEN;
    this.tileUpdate();
    this.world.markDirty();
    logger.debug(
      { world: this.world.name, x: this.data.x, y: this.data.y, item: this.data.fg, open: (this.data.flags & TileFlags.OPEN) !== 0, by: player.tankIDName },
      "chest toggled",
    );
    return true;
  }
}

/**
 * Treasure blocks (Mystery Block, Pot O' Gold, Locke's Mystery Box, Golden
 * Treasure Hoard, Deep Iron, Hidden Treasure, Pure Magic Ore). Plain tiles
 * with no extra data; breaking them spawns their loot table on the tile.
 */
export class TreasureTile extends Tile {
  public override onDrop(player: Player, destroyedItemId: number): void {
    if (destroyedItemId === LOCKE_MYSTERY_BOX_ID) {
      let itemId = pickWeighted(LOCKE_MYSTERY_BOX_LOOT);
      if (itemId === 2) itemId = pickRandomItem(1, 70);
      if (itemId > 0) this.spawnLoot(player, itemId, 1);
      return;
    }

    if (destroyedItemId === GOLDEN_TREASURE_HOARD_ID) {
      const itemId = pickWeighted(TREASURE_HOARD_LOOT);
      if (itemId === ITEM_ID.GEMS) {
        this.world.spawnGemsOnTile(this.data.x, this.data.y, randomRange(50, 200));
        return;
      }
      if (itemId === TOPAZ_BLOCK_ID) player.quests.grantEpicQuestCredit(14, true);
      this.spawnLoot(player, itemId, 1);
      return;
    }

    if (destroyedItemId === DEEP_IRON_ID) {
      this.spawnLoot(player, DEEP_IRON_ORE_ID, random(4) + 1);
      return;
    }

    const rarity = getItem(destroyedItemId)?.rarity ?? 0;
    this.world.spawnGemsOnTile(this.data.x, this.data.y, random(rarity) + 1);
  }

  /** Spawns a dropped object at a random offset inside the tile. */
  private spawnLoot(player: Player, itemId: number, amount: number, noSimilar = false): void {
    const x = this.data.x * 32 + 8 + this.world.giveOrTake(0, 12);
    const y = this.data.y * 32 + 8 + this.world.giveOrTake(0, 8);
    this.world.drop(player, x, y, itemId, amount, { tree: true, noSimilar });
  }
}
