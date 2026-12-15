import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ITEM_ID, TILE_FLAG_PASSWORD_DOOR, TileExtraTypes, TileFlags } from "../constants";
import type { World } from "../world";
import type { Door, TileData } from "../types";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { isInLockedArea } from "./entrance-tile";
import {
  isModOrSMod,
  isMutedOrTaped,
  playerHasAccessToEdit,
  stripColorCodes,
  stripDangerousFromChat,
  swearFilter,
} from "./tile-helpers";

const DOOR_TARGET_MAX = 24;
const DOOR_NAME_MAX = 64;
const DOOR_ID_MAX = 12;
const PASSWORD_MAX = 24;
const EASY_GUESS_IDS = new Set(["DOOR1", "DOORA", "OUT", "ABC", "123"]);
const VALID_DOOR_NAME = /^[A-Za-z0-9_:]*$/;

/** Official `IsValidWorldOrDoorName(name, 1, 0)`. */
function isValidWorldOrDoorName(name: string): boolean {
  return VALID_DOOR_NAME.test(name);
}

/**
 * Whether the tile is a Password Door: the official tile flag bit 0x200,
 * with the item id as a fallback for worlds saved before the flag existed.
 */
export function isPasswordDoorTile(data: TileData): boolean {
  return (data.flags & TILE_FLAG_PASSWORD_DOOR) !== 0 || data.fg === ITEM_ID.PASSWORD_DOOR;
}

/** Label sent to the client: explicit label, else the world part of the destination. */
export function doorDisplayLabel(door: Door | undefined): string {
  const label = door?.label ?? "";
  if (label) return label;
  const destination = door?.destination ?? "";
  const colon = destination.indexOf(":");
  return colon >= 0 ? destination.slice(0, colon) : destination;
}

/** Sends the player through a door destination (`WORLD:ID`, `:ID` or empty). */
export async function travelThroughDoor(player: Player, world: World, destination: string): Promise<void> {
  const [rawWorld, rawId] = (destination ?? "").split(":");
  const targetWorld = rawWorld?.trim().toUpperCase() || world.name;
  const targetId = rawId?.trim().toUpperCase() ?? "";

  if (targetWorld === "EXIT") {
    await player.leaveWorld();
    return;
  }

  if (targetWorld === world.name) {
    const door = (targetId && world.data.blocks.find((block) => block.door?.id?.toUpperCase() === targetId)) || world.mainDoor;
    const x = (door?.x ?? 0) * 32;
    const y = (door?.y ?? 0) * 32;

    player.state.x = x;
    player.state.y = y;
    player.variants.sendOnZoomCamera(10000, 1000);
    for (const other of world.players) {
      other.variants.sendOnSetFreezeState(player.netID, false);
      other.variants.sendOnSetPos(player.netID, x, y);
      other.variants.sendOnPlayPositioned("audio/door_open.wav", player.netID);
    }
    return;
  }

  const { worldManager } = await import("../world-manager");
  const destinationWorld = await worldManager.get(targetWorld);
  const door = (targetId && destinationWorld.data.blocks.find((block) => block.door?.id?.toUpperCase() === targetId)) || destinationWorld.mainDoor;
  await player.enterWorld(targetWorld, door?.x, door?.y);
}

/** Builds the official `door_edit` wrench dialog. */
export function doorEditDialog(world: World, data: TileData, itemMeta: ItemDefinition): string {
  const passwordDoor = isPasswordDoorTile(data);
  const dialog = new DialogBuilder()
    .defaultColor("`o")
    .addLabelWithIcon(`\`wEdit ${itemMeta.name}\`\``, itemMeta.id ?? 0, "big")
    .addInputBox("door_target", "Target World", data.door?.destination ?? "", DOOR_TARGET_MAX)
    .addInputBox("door_name", "Label", data.door?.label ?? "", 100)
    .addInputBox(
      "door_id",
      passwordDoor ? "Password" : "ID (optional)",
      (passwordDoor ? data.door?.password : data.door?.id) ?? "",
      passwordDoor ? PASSWORD_MAX - 1 : DOOR_ID_MAX - 1,
    );

  if (isInLockedArea(world, data)) {
    dialog.addCheckbox("checkbox_locked", "Is open to public", data.flags & TileFlags.PUBLIC ? "selected" : "not_selected");
  }

  return dialog.embed("tilex", data.x).embed("tiley", data.y).endDialog("door_edit", "Cancel", "OK").str();
}

/**
 * Doors, portals and the main door. Extra data: label string + lock byte.
 */
export class DoorTile extends Tile {
  public extraType = TileExtraTypes.DOOR;

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;

    // doors are public by default
    this.data.flags |= TileFlags.TILEEXTRA | TileFlags.PUBLIC;
    this.data.door = { destination: "", id: "", label: "" };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.door;
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(this.extraType);
    buffer.writeString(doorDisplayLabel(this.data.door));
    // 0x8 = locked
    buffer.writeU8(this.data.flags & TileFlags.PUBLIC ? 0x0 : 0x8);
  }

  /** Shared wrench permission check for door subclasses. */
  protected async wrenchAllowed(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }
    return true;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await this.wrenchAllowed(player))) return false;

    const itemMeta = getItem(this.data.fg);
    if (!itemMeta) return false;

    player.variants.sendOnDialogRequest(doorEditDialog(this.world, this.data, itemMeta));
    return true;
  }
}

registerDialog("door_edit", async (player, action) => {
  if (!action.contains("tilex") || !action.contains("tiley")) return;
  if (!action.contains("door_target")) return;

  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;

  if (!block.door || block.fg === ITEM_ID.MAIN_DOOR) {
    player.sendTextBubble("I was looking at a door but now it's gone.  Magic is real!", false);
    return;
  }

  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", false);
    return;
  }

  const targetWorld = action.get("door_target").toUpperCase();
  if (targetWorld.length > DOOR_TARGET_MAX) {
    player.sendTextBubble("That target world name is too long!", false);
    return;
  }

  if (!action.contains("door_name")) return;
  const doorName = stripDangerousFromChat(action.get("door_name"), 0);
  if (doorName.length >= DOOR_NAME_MAX) {
    player.sendTextBubble("That door name is too long!", false);
    return;
  }

  if (!action.contains("door_id")) return;
  const passwordDoor = isPasswordDoorTile(block);
  if (passwordDoor) block.flags |= TILE_FLAG_PASSWORD_DOOR;
  const doorId = action.get("door_id").toUpperCase();

  if (passwordDoor) {
    if (doorId.length >= PASSWORD_MAX) {
      player.sendTextBubble("That password is too long!", false);
      return;
    }
  } else {
    if (doorId.length >= DOOR_ID_MAX) {
      player.sendTextBubble("That door ID is too long!", false);
      return;
    }
    if (doorId.length === 1 || doorId.length === 2 || EASY_GUESS_IDS.has(doorId)) {
      player.sendTextBubble(
        "`4Warning:`` That doorID is easy to guess.  People can use a doorID to warp directly in to this point from another world!",
        false,
      );
    }
  }

  const cleanTarget = swearFilter(stripColorCodes(targetWorld));
  const cleanId = swearFilter(stripColorCodes(doorId));
  const cleanName = swearFilter(doorName);
  if (!isValidWorldOrDoorName(cleanTarget) || !isValidWorldOrDoorName(cleanId)) {
    player.sendTextBubble("Sorry, spaces and special characters are not allowed in world or door names.", false);
    return;
  }

  if (!isModOrSMod(player) && !(await playerHasAccessToEdit(world, player, block))) {
    player.sendTextBubble("I was looking at a door but now it's gone.  Magic is real!", false);
    return;
  }

  const label = passwordDoor && cleanName.length === 0 ? "Password Door" : cleanName;
  const previousDoor = block.door;
  block.door = {
    ...previousDoor,
    label,
    destination: cleanTarget,
    ...(passwordDoor ? { password: cleanId } : { id: cleanId }),
  };

  if (isInLockedArea(world, block)) {
    const openToPublic = action.contains("checkbox_locked") ? action.get("checkbox_locked") !== "0" : true;
    if (openToPublic) block.flags |= TileFlags.PUBLIC;
    else block.flags &= ~TileFlags.PUBLIC;
  }

  new DoorTile(world, block).tileUpdate();
  world.markDirty();
});
