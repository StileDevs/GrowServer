import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import { logger } from "../../../utils/logger";
import { LockPermission } from "../constants";
import { Tile } from "../tile";
import type { Player } from "../../player";
import type { TileData } from "../types";
import { BlockFlags } from "../constants";
import { isModOrSMod, itemName, playerHasAccessToEdit } from "./tile-helpers";

const MAX_STACKS = 20;
const MAX_USE_DISTANCE = 6 * 32;
const VALID_STORAGE_ITEM_EXCLUDED = new Set([112, 980, 18, 1424, 4226]);

function storageItems(data: TileData): Array<{ itemId: number; count: number }> {
  if (!data.storageBlock) data.storageBlock = { items: [] };
  return data.storageBlock.items;
}

function totalStored(items: Array<{ itemId: number; count: number }>): number {
  return items.reduce((sum, entry) => sum + entry.count, 0);
}

function isNearTile(player: Player, tile: TileData): boolean {
  const dx = player.state.x - (tile.x * 32 + 16);
  const dy = player.state.y - (tile.y * 32 + 16);
  return dx * dx + dy * dy <= MAX_USE_DISTANCE * MAX_USE_DISTANCE;
}

function itemUntradeable(itemId: number): boolean {
  const meta = getItem(itemId);
  return Boolean(meta && ((meta.flags ?? 0) & BlockFlags.UNTRADEABLE) !== 0);
}

function validateStorageItem(player: Player, itemId: number, count: number, box: TileData): boolean {
  const meta = getItem(itemId);
  if (!meta || count < 1 || player.inventory.getAmount(itemId) < count) {
    player.sendTextBubble("You don't have that!", false);
    return false;
  }
  const storedUntradeable = itemUntradeable(box.fg);
  const itemIsUntradeable = itemUntradeable(itemId);
  if (storedUntradeable !== itemIsUntradeable) {
    player.sendTextBubble(itemIsUntradeable ? "You can't store Untradeable items there!" : "You can't store tradeable items there!", false);
    return false;
  }
  if (!VALID_STORAGE_ITEM_EXCLUDED.has(itemId) && itemId !== 0 && itemId !== 32) {
    if (meta.type === 0x40) {
      player.sendTextBubble("Fish need water to live in!", false);
      return false;
    }
    return true;
  }
  player.sendTextBubble("No sir.", false);
  return false;
}

/** Sends the storage block dialog to a player. */
export function sendStorageDialog(player: Player, world: import("../world").World, block: TileData): void {
  if (getItem(block.fg)?.type !== 97 || !block.storageBlock) return;
  if (!isNearTile(player, block)) {
    player.sendTextBubble("`5[`2I'll need to get closer``]``", false);
    return;
  }
  const locked = block.lockedBy !== undefined || world.getOwnerPlayerId() !== undefined;
  const owner = (world.getOwnerPlayerId() !== undefined && world.getOwnerPlayerId() === player.playerId) || isModOrSMod(player) || player.isDeveloper;
  if (!locked && !owner) {
    player.sendTextBubble("`5[`2World Lock the world first!``]``", false);
    return;
  }

  const items = storageItems(block);
  const meta = getItem(block.fg);
  const dialog = new DialogBuilder()
    .defaultColor("`o")
    .addLabelWithIcon(`\`w${meta?.name ?? "Storage Box"}\`\``, block.fg, "big")
    .addSpacer("small")
    .embed("tilex", block.x)
    .embed("tiley", block.y);

  if (!owner) {
    dialog.raw("add_textbox|Only the World Lock owner has access to this box.");
  } else {
    dialog.raw(`add_textbox|\`w${totalStored(items)}\`\` items stored.|left|\nadd_textbox| It is ${items.length === 0 ? "empty" : "contains:"}|left|\n`);
    items.forEach((entry, index) => {
      const name = itemName(entry.itemId);
      const display = owner ? `${entry.count} ${name}` : name.slice(0, 12) + (name.length > 12 ? "..." : "");
      dialog.addButtonWithIcon(`itm${index + 1}`, entry.itemId, display, "frame");
    });
    if (items.length < MAX_STACKS) {
      dialog.addItemPicker("itemid", "`wDeposit Item``", "Choose an item to store");
    }
  }
  dialog.raw("end_dialog|storage|Exit||\n");
  player.variants.sendOnDialogRequest(dialog.str());
}

/** Storage Box / Untrade-a-Box and variants. */
export class StorageBlockTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.storageBlock = { items: [] };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    const items = this.data.storageBlock?.items ?? [];
    for (const entry of items) {
      if (entry.itemId > 0 && entry.count > 0) this.world.drop(player, this.data.x * 32 + 8, this.data.y * 32 + 8, entry.itemId, entry.count);
    }
    await super.onDestroy(player);
    delete this.data.storageBlock;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }
    sendStorageDialog(player, this.world, this.data);
    return true;
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(0x36);
    buffer.writeString(JSON.stringify(this.data.storageBlock?.items ?? []));
  }
}

function openStoragePicker(player: Player, block: TileData, itemId: number, storedCount: number): void {
  const total = totalStored(storageItems(block));
  let raw =
    `add_textbox|You have \`w${player.inventory.getAmount(itemId)} ${itemName(itemId)}\`\`. How many to store?|left|\n` +
    `embed_data|itemid|${itemId}\n` +
    "add_text_input|itemcount||10|\n";
  if (storedCount > 0) raw += `add_textbox|(The box already contains ${storedCount}.)|left|\n`;
  raw += `add_textbox|${total} items stored.|left|\n`;
  raw += "add_button|do_add|Store Items|noflags|0|0|\n";
  raw += "add_button|do_take|Take Items|noflags|0|0|\n";
  raw += "end_dialog|storage|Cancel||\n";
  player.variants.sendOnDialogRequest(raw);
}

registerDialog("storage", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== 97 || !block.storageBlock) return;

  const owner = (world.getOwnerPlayerId() !== undefined && world.getOwnerPlayerId() === player.playerId) || player.isDeveloper;
  if (!owner && !isModOrSMod(player)) {
    player.sendTextBubble("That's not your box!", false);
    return;
  }

  const clicked = action.get("buttonClicked");
  if (!clicked || clicked === "refresh") {
    sendStorageDialog(player, world, block);
    return;
  }

  const items = storageItems(block);
  if (clicked.startsWith("itm")) {
    const index = Number.parseInt(clicked.slice(3), 10) - 1;
    if (index < 0 || index >= items.length) return;
    const entry = items[index]!;
    openStoragePicker(player, block, entry.itemId, entry.count);
    return;
  }

  const itemId = action.getInt("itemid", 0, -1);
  let count = action.getInt("itemcount", 0, 0);
  if (itemId <= 0 || count <= 0) return;

  if (clicked === "do_add") {
    if (items.length >= MAX_STACKS && !items.some((entry) => entry.itemId === itemId)) {
      player.sendTextBubble("The box is already full!", false);
      return;
    }
    const meta = getItem(itemId);
    if (!meta) return;
    const existing = items.find((entry) => entry.itemId === itemId);
    const maxAmount = meta.maxAmount || 200;
    if (existing && existing.count >= maxAmount) {
      player.sendTextBubble("You can't fit any more of those in the box!", false);
      return;
    }
    if (!validateStorageItem(player, itemId, count, block)) return;
    if (existing) count = Math.min(count, maxAmount - existing.count);
    count = Math.min(count, player.inventory.getAmount(itemId));
    if (count <= 0) {
      player.sendTextBubble(`You can't store any more \`2${meta.name}\`\` in there!`, false);
      return;
    }
    if (existing) existing.count += count;
    else items.push({ itemId, count });
    player.removeItemInven(itemId, count, true);
    new StorageBlockTile(world, block).tileUpdate();
    sendStorageDialog(player, world, block);
    player.sendTextBubble(`Stored \`w${count} ${meta.name}\`\` in the ${itemName(block.fg)}.`, false);
    world.markDirty();
    return;
  }

  if (clicked === "do_take") {
    const meta = getItem(itemId);
    const existing = items.find((entry) => entry.itemId === itemId);
    if (!meta || !existing) {
      player.sendTextBubble("You couldn't pick those up!", false);
      return;
    }
    const maxAmount = meta.maxAmount || 200;
    const owned = player.inventory.getAmount(itemId);
    count = Math.min(count, existing.count);
    if (owned + count > maxAmount) count = Math.max(0, maxAmount - owned);
    if (count <= 0) {
      player.sendTextBubble("You can't hold any more of those!", false);
      return;
    }
    if (!player.inventory.canAddItem(itemId, count)) {
      player.sendTextBubble("You don't have room to carry those!", false);
      return;
    }
    existing.count -= count;
    if (existing.count <= 0) items.splice(items.indexOf(existing), 1);
    player.addItemInven(itemId, count, true);
    new StorageBlockTile(world, block).tileUpdate();
    sendStorageDialog(player, world, block);
    player.sendTextBubble(`Removed \`w${count} ${meta.name}\`\` from the ${itemName(block.fg)}.`, false);
    world.markDirty();
  }
});
