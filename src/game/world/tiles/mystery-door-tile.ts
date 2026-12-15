import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { TileExtraTypes } from "../constants";
import { DoorTile, travelThroughDoor } from "./door-tile";
import { isModOrSMod, isMutedOrTaped, playerHasAccessToEdit, stripColorCodes, stripDangerousFromChat } from "./tile-helpers";

/** Client id of the Mystery Door item. */
export const MYSTERY_DOOR_ITEM = 4718;
const MAX_DESTINATIONS = 5;
const MAX_DESTINATION_LENGTH = 25;
const VALID_NAME = /^[A-Z0-9:]+$/;

/** Mystery Door: label/id/destination pool. Client payload is type + label. */
export class MysteryDoorTile extends DoorTile {
  public override extraType = TileExtraTypes.DOOR;

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.door = { destination: "", id: "", label: "", doors: [] };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.door;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await this.wrenchAllowed(player))) return false;
    sendRandomDoorDialog(player, this.data.x, this.data.y, this.data);
    return true;
  }

  public override serialize(buffer: ExtendBuffer): void {
    // Mystery Door uses the special DOOR client branch: type + label only.
    buffer.writeU8(this.extraType);
    buffer.writeString(this.data.door?.label ?? "");
  }
}

function sendRandomDoorDialog(player: Player, x: number, y: number, data: { fg: number; door?: { label?: string; id?: string; doors?: string[] } }): void {
  const meta = getItem(data.fg);
  const doors = data.door?.doors ?? [];
  let raw =
    `set_default_color|\`o\nadd_label_with_icon|big|\`w${meta?.name ?? "Mystery Door"}\`\`|left|${data.fg}|\nembed_data|tilex|${x}\nembed_data|tiley|${y}\n` +
    `add_text_input|door_name|Label|${data.door?.label ?? ""}|100|\n` +
    `add_text_input|door_id|ID (optional)|${data.door?.id ?? ""}|11|\n` +
    "add_smalltext|Add up to 5 buttons the player can push, and what Door ID they lead to.|left|\n";
  for (let index = 0; index < MAX_DESTINATIONS; index++) {
    raw += `add_text_input|dest${index}||${doors[index] ?? ""}|128|\n`;
  }
  raw += "end_dialog|random_door|Cancel|OK|\n";
  player.variants.sendOnDialogRequest(raw);
}

registerDialog("random_door", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (block.fg !== MYSTERY_DOOR_ITEM) {
    player.sendTextBubble("Huh? The Mystery Door is gone!", false);
    return;
  }
  if (!((await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player))) {
    player.sendTextBubble("You can't edit that!", false);
    return;
  }
  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", false);
    return;
  }

  const door = (block.door ??= { label: "", destination: "", id: "", doors: [] });
  door.doors ??= [];
  let changed = false;

  const rawName = action.get("door_name");
  if (rawName) {
    const name = stripDangerousFromChat(rawName, 1);
    if (name !== (door.label ?? "")) {
      door.label = name.slice(0, 64);
      changed = true;
    }
  }

  const rawId = action.get("door_id");
  if (rawId) {
    const id = stripColorCodes(stripDangerousFromChat(rawId, 1).toUpperCase());
    if (id !== (door.id ?? "")) {
      door.id = id;
      changed = true;
    }
  }

  const nextDoors: string[] = [];
  for (let index = 0; index < MAX_DESTINATIONS; index++) {
    const raw = action.get(`dest${index}`);
    if (!raw) continue;
    const value = stripColorCodes(stripDangerousFromChat(raw, 1).toUpperCase());
    if (value.length >= MAX_DESTINATION_LENGTH) {
      player.sendTextBubble("That target world name is too long!", false);
      return;
    }
    if (!VALID_NAME.test(value)) {
      player.sendTextBubble("Sorry, spaces and special characters are not allowed in world or door names.", false);
      return;
    }
    nextDoors.push(value);
  }

  const previous = JSON.stringify(door.doors);
  if (previous !== JSON.stringify(nextDoors)) {
    door.doors = nextDoors;
    changed = true;
  }
  if (!changed) return;

  player.sendTextBubble("`2Door updated.``", false);
  player.sendSfx("audio/page_turn.wav");
  new MysteryDoorTile(world, block).tileUpdate();
  world.markDirty();
});

/** Picks a random configured destination and sends the player through. */
export async function useMysteryDoor(player: Player, world: import("../world").World, block: import("../types").TileData): Promise<boolean> {
  if (block.fg !== MYSTERY_DOOR_ITEM || !block.door) return false;
  const options = (block.door.doors ?? []).filter((entry) => entry.length > 0);
  if (options.length === 0) return false;
  const choice = options[Math.floor(Math.random() * options.length)]!;
  await travelThroughDoor(player, world, choice);
  return true;
}
