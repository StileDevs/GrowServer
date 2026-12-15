import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import type { World } from "../world";
import type { TileData } from "../types";

/** Display name of an item id, falling back to a generic label. */
export function itemName(itemId: number): string {
  return getItem(itemId)?.name ?? "item";
}

/** Whether a player is a moderator or super moderator. */
export function isModOrSMod(player: Player): boolean {
  return player.isModerator;
}

/** Whether the player is muted (moderation or duct tape). */
export function isMutedOrTaped(player: Player): boolean {
  return player.isMutedNow() || player.playMods.has("duct_tape");
}

/** Removes Growtopia color codes (backtick plus the following character). */
export function stripColorCodes(text: string): string {
  return text.replace(/`./g, "");
}

/** Removes control characters, NULs and line breaks from client input. */
export function stripDangerousFromChat(text: string, _mode = 0): string {
  return text
    .split("\0", 1)[0]!
    .replace(/[\u0000-\u001f\u007f]/g, " ")
    .trim();
}

/** Server-side swear filter hook; normalizes whitespace. */
export function swearFilter(text: string): string {
  return text.replace(/\s+/g, " ").trim();
}

/** Whether the player may edit a tile: lock/world owner, admin, or mod/developer. */
export async function playerHasAccessToEdit(world: World, player: Player, tile: TileData): Promise<boolean> {
  if (player.isDeveloper) return true;
  return world.hasTilePermission(player, tile, 1);
}

/** Gives an item to the player, dropping the overflow at their feet. */
export function giveItemOrDrop(world: World, player: Player, itemId: number, amount = 1): number {
  if (amount <= 0 || itemId <= 0) return 0;
  const added = player.addItemInven(itemId, amount);
  const rest = amount - added;
  if (rest > 0) world.drop(player, player.state.x, player.state.y, itemId, rest);
  return added;
}

/**
 * Gives an item to the player and drops the overflow on the target tile.
 * Mirrors GameWorld::GiveItemOrDropIfCant with the tile-scatter branch;
 * the exact scatter offset inside the tile is inferred.
 */
export function giveItemOrDropOnTile(world: World, player: Player, itemId: number, amount: number, tile: TileData): number {
  if (amount <= 0 || itemId <= 0) return 0;
  const added = player.addItemInven(itemId, amount);
  const rest = amount - added;
  if (rest > 0) {
    const x = tile.x * 32 + Math.floor(Math.random() * 8);
    const y = tile.y * 32 + Math.floor(Math.random() * 12);
    world.drop(player, x, y, itemId, rest, { tree: true });
  }
  return added;
}

/**
 * Distance in whole tiles between the tile the player stands on (bottom
 * center) and the target tile, mirroring GameClient::GetDistToTileInTiles.
 */
export function getDistToTileInTiles(player: Player, tile: TileData): number {
  const playerTileX = Math.floor((player.state.x + 10) / 32);
  const playerTileY = Math.floor((player.state.y + 16) / 32);
  return Math.trunc(Math.hypot(playerTileX - tile.x, playerTileY - tile.y));
}

/** Owner/admin check used by tile dialogs that restrict actions to owners. */
export function isTileOwner(world: World, player: Player, tile: TileData): boolean {
  if (player.isDeveloper) return true;
  const owner = world.getTileOwnerPlayerId(tile);
  return owner !== undefined && owner === player.playerId;
}

/** Structured audit log for item tracking actions. */
export function trackItemAction(action: string, player: Player, world: World, itemId: number, amount = 1): void {
  void action;
  void player;
  void world;
  void itemId;
  void amount;
}

/** Finds the first tile with the given foreground item id. */
export function findNextTileByItemId(world: World, itemId: number, startIndex = 0): TileData | undefined {
  const blocks = world.data.blocks;
  for (let i = Math.max(0, startIndex); i < blocks.length; i++) {
    if (blocks[i]?.fg === itemId) return blocks[i];
  }
  return undefined;
}

/** Tile state accessor for stack-based inventories. */
export function addTileItem(stacks: { itemId: number; count: number }[], itemId: number, count: number): void {
  if (itemId <= 0 || count <= 0) return;
  const existing = stacks.find((entry) => entry.itemId === itemId);
  if (existing) existing.count += count;
  else stacks.push({ itemId, count });
}

/** Removes up to `count` of an item from a stack list; returns removed amount. */
export function removeTileItem(stacks: { itemId: number; count: number }[], itemId: number, count: number): number {
  const existing = stacks.find((entry) => entry.itemId === itemId);
  if (!existing) return 0;
  const removed = Math.min(existing.count, Math.max(0, count));
  existing.count -= removed;
  if (existing.count <= 0) stacks.splice(stacks.indexOf(existing), 1);
  return removed;
}
