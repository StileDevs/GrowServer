import type { ItemDefinition } from "grow-items";
import { Collection } from "../../../utils/collection";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { logger } from "../../../utils/logger";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, TileFlags } from "../constants";
import type { TileData } from "../types";
import { isModOrSMod, isMutedOrTaped, playerHasAccessToEdit, stripDangerousFromChat, swearFilter } from "./tile-helpers";

const MANNEQUIN_SKIN = 0xb4b4b4ff;
const SLOT_COUNT = 9;
const ACTION_COOLDOWN_MS = 5000;
const lastMannequinAction = new Collection<number, number>();

function mannequinState(data: TileData): { label: string; clothes: number[] } {
  if (!data.mannequin) data.mannequin = { label: "", clothes: Array<number>(SLOT_COUNT).fill(0) };
  const clothes = data.mannequin.clothes;
  while (clothes.length < SLOT_COUNT) clothes.push(0);
  return data.mannequin;
}

function clothingSlot(item: ItemDefinition): number {
  if (item.type !== ActionTypes.CLOTHES && item.type !== ActionTypes.ANCES) return -1;
  const slot = item.bodyPartType ?? -1;
  return slot >= 0 && slot < SLOT_COUNT ? slot : -1;
}

/** Whether the item is a mannequin block (all cosmetic variants share type 49). */
export function isMannequinTile(data: TileData): boolean {
  return getItem(data.fg)?.type === ActionTypes.MANNEQUIN;
}

/** Mannequins: dress with clothing items, punch to remove clothes, write a sign. */
export class MannequinTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.mannequin = { label: "", clothes: Array<number>(SLOT_COUNT).fill(0) };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    const clothes = this.data.mannequin?.clothes ?? [];
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      const itemId = clothes[slot] ?? 0;
      if (itemId > 0) this.world.drop(player, this.data.x * 32 + 8, this.data.y * 32 + 8, itemId, 1);
    }
    await super.onDestroy(player);
    delete this.data.mannequin;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addTextBox("To dress, tap on a clothing item then tap on the mannequin. To remove clothes, punch it.<CR><CR>It will go into your backpack if you have room.<CR><CR>What would you like to write on its sign?``")
      .addInputBox("sign_text", "", "", 128)
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y)
      .endDialog("mannequin_edit", "Cancel", "OK")
      .str();
    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  public override async onPunch(player: Player): Promise<boolean> {
    const state = mannequinState(this.data);
    const occupied = state.clothes.map((id, slot) => ({ id, slot })).filter((entry) => entry.id > 0);
    if (occupied.length === 0) return super.onPunch(player);

    if (!player.isDeveloper && !(await this.world.hasTilePermission(player, this.data, 2))) {
      await this.onPunchFail(player);
      return false;
    }

    const entry = occupied[occupied.length - 1]!;
    if (!player.inventory.canAddItem(entry.id, 1)) {
      player.sendTextBubble("You don't have room for the item!", true);
      return false;
    }
    state.clothes[entry.slot] = 0;
    player.addItemInven(entry.id, 1);
    player.sendPlayPositioned("audio/change_clothes.wav");
    this.tileUpdate();
    this.world.markDirty();
    return true;
  }

  public override async onItemUse(player: Player, item: ItemDefinition): Promise<boolean> {
    const slot = clothingSlot(item);
    if (slot < 0) return false;

    if (!(await playerHasAccessToEdit(this.world, player, this.data)) && !isModOrSMod(player)) {
      player.sendTextBubble("That mannequin isn't yours!", true);
      return true;
    }

    const itemId = item.id ?? 0;
    if (!player.inventory.hasItem(itemId)) {
      player.sendTextBubble("You don't have that item anymore", true);
      return true;
    }

    const state = mannequinState(this.data);
    if (state.clothes[slot] === itemId) {
      player.sendTextBubble("You giggle as swap two identical items", true);
      return true;
    }

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addTextBox(`Do you really want to put your ${item.name} on the mannequin?`)
      .embed("put", itemId)
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y)
      .endDialog("mannequin_edit", "No", "Yes")
      .str();
    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  /** Applies an owned clothing item to the mannequin, swapping out any previous piece. */
  public applyClothing(player: Player, itemId: number): void {
    const item = getItem(itemId);
    if (!item) {
      player.sendTextBubble("You don't have that item anymore", true);
      return;
    }
    const slot = clothingSlot(item);
    if (slot < 0) {
      player.sendTextBubble("That would just be weird.  Try putting clothes on your mannequin instead!", true);
      return;
    }

    const last = lastMannequinAction.get(player.playerId) ?? 0;
    const now = Date.now();
    if (now - last < ACTION_COOLDOWN_MS) {
      player.sendTextBubble("Wait a few seconds!", true);
      return;
    }

    if (!player.inventory.hasItem(itemId)) {
      player.sendTextBubble("You don't have that item anymore", true);
      return;
    }

    const state = mannequinState(this.data);
    const previous = state.clothes[slot] ?? 0;
    if (previous === itemId) {
      player.sendTextBubble("You giggle as swap two identical items", true);
      return;
    }
    if (previous > 0 && !player.inventory.canAddItem(previous, 1)) {
      player.sendTextBubble("You don't have room for the item!", true);
      return;
    }

    const removed = player.removeItemInven(itemId, 1);
    if (removed <= 0) {
      player.sendTextBubble("You don't have that item anymore", true);
      return;
    }
    if (previous > 0) player.addItemInven(previous, 1);
    state.clothes[slot] = itemId;
    lastMannequinAction.set(player.playerId, now);

    this.world.playPositioned("audio/change_clothes.wav", player.netID);
    this.tileUpdate();
    this.world.markDirty();
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const state = mannequinState(this.data);
    buffer.writeU8(14);
    buffer.writeString(state.label);
    buffer.writeU8(0);
    buffer.writeU32(MANNEQUIN_SKIN);
    for (let slot = 0; slot < SLOT_COUNT; slot++) {
      buffer.writeU16(state.clothes[slot] ?? 0);
    }
  }
}

registerDialog("mannequin_edit", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (!isMannequinTile(block)) {
    player.sendTextBubble("Huh? The mannequin up and walked off.", true);
    return;
  }

  const tile = new MannequinTile(world, block);
  const putId = action.getInt("put", 0, -1);
  if (putId > 0) {
    const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
    if (!editor) {
      player.sendTextBubble("That mannequin isn't yours!", true);
      return;
    }
    tile.applyClothing(player, putId);
    return;
  }

  if (!action.contains("sign_text") && action.get("buttonClicked") !== "OK") return;
  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", true);
    return;
  }
  if (!(await playerHasAccessToEdit(world, player, block)) && !isModOrSMod(player)) {
    player.sendTextBubble("Huh? The mannequin up and walked off.", true);
    return;
  }

  const raw = action.get("sign_text");
  const label = swearFilter(stripDangerousFromChat(raw, 0));
  const state = mannequinState(block);
  if (state.label === label) return;
  state.label = label;
  logger.info({ player: player.displayName, world: world.name, label }, "mannequin sign changed");
  tile.tileUpdate();
  world.markDirty();
});
