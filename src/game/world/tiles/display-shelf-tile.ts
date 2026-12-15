import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, BlockFlags, TileExtraTypes, TileFlags } from "../constants";
import type { TileData } from "../types";
import { isModOrSMod, itemName, playerHasAccessToEdit } from "./tile-helpers";

const SLOT_KEYS = ["replace1", "replace2", "replace3", "replace4"] as const;

interface DisplayShelfData {
  slots: number[];
}

function shelfState(data: TileData): DisplayShelfData {
  if (!data.displayShelf) data.displayShelf = { slots: [0, 0, 0, 0] };
  while (data.displayShelf.slots.length < 4) data.displayShelf.slots.push(0);
  return data.displayShelf;
}

/** Display Shelf: four independent item display slots. */
export class DisplayShelfTile extends Tile {
  public extraType = TileExtraTypes.DISPLAY_SHELF;

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.displayShelf = { slots: [0, 0, 0, 0] };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    const slots = shelfState(this.data).slots;
    for (const itemId of slots) {
      if (itemId > 0) this.world.drop(player, this.data.x * 32 + 8, this.data.y * 32 + 8, itemId, 1);
    }
    await super.onDestroy(player);
    delete this.data.displayShelf;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const meta = getItem(this.data.fg);
    const slots = shelfState(this.data).slots;
    const editor = (await playerHasAccessToEdit(this.world, player, this.data)) || isModOrSMod(player);
    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addLabelWithIcon(`\`w${meta?.name ?? "Display Shelf"}\`\``, this.data.fg, "big")
      .addSpacer("small")
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y);

    if (!editor) {
      dialog.raw("add_textbox|Items on display here:|left|\n");
      for (const itemId of slots) {
        if (itemId > 0) dialog.raw(`add_smalltext|\`2${itemName(itemId)}\`\`|left|\n`);
      }
      dialog.raw("end_dialog|dispshelf|Okay||\n");
      player.variants.sendOnDialogRequest(dialog.str());
      return true;
    }

    for (let index = 0; index < 4; index++) {
      const itemId = slots[index] ?? 0;
      const label = itemId > 0 ? `Item ${index + 1}: \`2${itemName(itemId)}\`\`` : "`4Display an item``";
      dialog.raw(`add_item_picker|${SLOT_KEYS[index]!}|${label}|Select any item to display|\n`);
    }
    dialog.addButton("remove", "Take All Items").raw("end_dialog|dispshelf|Okay||\n");
    player.variants.sendOnDialogRequest(dialog.str());
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const slots = shelfState(this.data).slots;
    // client order matches the original extra fields: slot 2, slot 1, slot 3, slot 4
    buffer.writeU8(this.extraType);
    buffer.writeU32(slots[1] ?? 0);
    buffer.writeU32(slots[0] ?? 0);
    buffer.writeU32(slots[2] ?? 0);
    buffer.writeU32(slots[3] ?? 0);
  }
}

const WOLFY_ITEMS = new Set([2992, 4364]);
const REFUSED_ITEM = 1424;

registerDialog("dispshelf", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.DISPLAY_SHELF) return;

  const tile = new DisplayShelfTile(world, block);
  if (!((await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player))) return;
  const slots = shelfState(block).slots;
  let changed = false;

  for (let index = 0; index < 4; index++) {
    const rawValue = action.getInt(SLOT_KEYS[index]!, 0, -1);
    if (rawValue === -1) continue;
    const itemId = rawValue;
    if (!player.inventory.hasItem(itemId)) {
      player.sendTextBubble("You don't have that.", false);
      return;
    }
    const meta = getItem(itemId);
    if (!meta) continue;
    if ((meta.flags ?? 0) & BlockFlags.UNTRADEABLE) {
      player.sendTextBubble("You can't display untradeable items.", false);
      return;
    }
    if (WOLFY_ITEMS.has(itemId) && (player.playMods.has("wolfy") || player.playMods.has("werewolf"))) {
      player.sendTextBubble("You're too wolfy.", false);
      return;
    }
    if (meta.type === 0x40) {
      player.sendTextBubble("If you wanna display a fish, use a fish tank!", false);
      return;
    }
    if (itemId === REFUSED_ITEM) {
      player.sendTextBubble("No sir.", false);
      return;
    }

    const previous = slots[index] ?? 0;
    if (previous > 0) {
      if (!player.inventory.canAddItem(previous)) {
        player.sendTextBubble(`No room to take ${itemName(previous)}`, false);
        return;
      }
      player.addItemInven(previous, 1, false);
      player.variants.sendOnConsoleMessage(`Picked up 1 ${itemName(previous)}.`);
    }

    slots[index] = itemId;
    player.removeItemInven(itemId, 1, false);
    player.variants.sendOnConsoleMessage(`Put ${meta.name ?? "item"} on display.`);
    changed = true;
  }

  if (action.get("buttonClicked") === "remove") {
    for (let index = 0; index < 4; index++) {
      const itemId = slots[index] ?? 0;
      if (itemId <= 0) continue;
      if (!player.inventory.canAddItem(itemId)) {
        player.sendTextBubble(`No room to take ${itemName(itemId)}`, false);
        continue;
      }
      player.addItemInven(itemId, 1, false);
      slots[index] = 0;
      player.variants.sendOnConsoleMessage(`Picked up 1 ${itemName(itemId)}.`);
      changed = true;
    }
  }

  if (changed) {
    tile.tileUpdate();
    world.markDirty();
  }
});
