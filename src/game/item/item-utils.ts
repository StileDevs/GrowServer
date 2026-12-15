import type { ItemDefinition } from "grow-items";
import { items } from "./item-info";
import { RECYCLE_VALUES } from "./recycle-values";

/**
 * Looks up an item definition from the loaded items.dat by numeric ID.
 */
export function getItem(id: number): ItemDefinition | undefined {
  return items?.meta.items.get(id);
}

/**
 * Looks up an item definition and throws when it does not exist.
 */
export function requireItem(id: number): ItemDefinition {
  const item = getItem(id);
  if (!item) throw new Error(`unknown item id ${id}`);
  return item;
}

/**
 * Returns the seed ID of a block (blocks use even IDs, their seed is the next odd ID).
 */
export function seedIdOf(blockId: number): number {
  return blockId % 2 === 0 ? blockId + 1 : blockId;
}

const BASE_ITEM_RANGES: ReadonlyArray<readonly [start: number, length: number, base: number]> = [
  [0x246, 10, 0x246],
  [0x268, 4, 0x268],
  [0x272, 0x18, 0x272],
  [0x2e6, 8, 0x2e6],
  [0x322, 0xc, 0x322],
  [0x10d4, 0xc, 0x4ea],
  [0x4ea, 0xe, 0x4ea],
  [0x81a, 0x78, 0x81a],
  [0x892, 10, 0x892],
  [0x8f4, 10, 0x8f4],
  [0x904, 10, 0x904],
  [0x910, 10, 0x910],
  [0x91c, 10, 0x91c],
  [0xa58, 0xc, 0xa58],
  [0xa64, 0xc, 0xa64],
  [0xa70, 0xc, 0xa70],
  [0xa7c, 0xc, 0xa7c],
  [0xafe, 0x14, 0xafe],
  [0xb12, 0x14, 0xb12],
  [0xd96, 0x10, 0xd96],
  [0xdac, 0xc, 0xdac],
  [0x12b0, 8, 0x12b0],
];

/**
 * Maps a color/style variant item ID back to the first item of its family.
 * Mirrors ItemInfoManager::GetBaseItem from the official server.
 */
export function getBaseItem(itemId: number): number {
  const item = getItem(itemId);
  if (!item || ((item.flags ?? 0) & 0x800) === 0) return itemId;
  const parity = itemId % 2;
  for (const [start, length, base] of BASE_ITEM_RANGES) {
    if (itemId >= start && itemId - start < length) return parity + base;
  }
  return itemId;
}

export interface RecycleValues {
  /** True when the values are fixed rather than a random range. */
  fixed: boolean;
  lo: number;
  hi: number;
}

/**
 * Computes the gem recycle bounds for an item, matching GetRecycleValues.
 */
export function getRecycleValues(itemId: number): RecycleValues {
  const candidate = itemId - 1 + (itemId % 2 === 0 ? 1 : 0);
  const baseId = getBaseItem(candidate);
  const fixedValue = RECYCLE_VALUES.get(baseId);
  if (fixedValue !== undefined && fixedValue !== 0) {
    const value = fixedValue > 20000 || fixedValue < 0 ? 0 : fixedValue;
    return { fixed: true, lo: value, hi: value };
  }

  const baseItem = getItem(baseId);
  if (!baseItem) return { fixed: true, lo: 0, hi: 0 };
  const rarity = baseItem.rarity ?? 0;
  if (rarity === 999) return { fixed: true, lo: 0, hi: 0 };
  if (rarity === 1) return { fixed: false, lo: 0, hi: 0 };

  const seed = getItem(baseId + 1);
  const recipe = seed?.recipe ?? [];
  if (seed && (recipe[0] ?? 0) === 0 && (recipe[1] ?? 0) === 0) {
    return { fixed: true, lo: 0, hi: 0 };
  }

  const quarter = rarity >> 2;
  let hi = quarter;
  if (rarity < 0x1f) {
    if (quarter === 0) return { fixed: false, lo: 0, hi: 0 };
    hi = (quarter * 3) >> 2;
  }
  if (hi > 0xfa) hi = 0xfa;
  return { fixed: false, lo: 0, hi };
}

/**
 * Rolls the gems recycled from `count` copies of an item, matching
 * RecycleGemAmount (5% chance of one bonus gem per copy).
 */
export function recycleGemAmount(itemId: number, count: number): number {
  const values = getRecycleValues(itemId);
  if (values.fixed) return values.lo * count;
  let total = 0;
  for (let i = 0; i < count; i++) {
    const bonus = Math.floor(Math.random() * 20) === 0 ? 1 : 0;
    const span = values.hi + 1 - values.lo;
    const roll = span > 0 ? values.lo + Math.floor(Math.random() * span) : values.lo;
    total += bonus + roll;
  }
  return total;
}
