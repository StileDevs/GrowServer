import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { ITEM_ID, TILE_FLAG_PASSWORD_DOOR, TileFlags } from "../constants";
import { DoorTile, isPasswordDoorTile, travelThroughDoor } from "./door-tile";
import type { TileData } from "../types";

/** Client id of the Password Door item. */
export const PASSWORD_DOOR_ITEM = ITEM_ID.PASSWORD_DOOR;

/**
 * Sends the password prompt the client answers with `password_reply`.
 * Official label fallback is the item base name, never the door destination.
 */
export function sendPasswordDoorDialog(player: Player, data: TileData): void {
  const meta = getItem(data.fg);
  const label = data.door?.label || meta?.name || "Password Door";
  const dialog = new DialogBuilder()
    .defaultColor("`o")
    .addLabelWithIcon(`\`w${label}\`\``, data.fg, "big")
    .addTextBox("The door requires a password.")
    .addInputBox("password", "Password", "", 24)
    .embed("tilex", data.x)
    .embed("tiley", data.y)
    .endDialog("password_reply", "Cancel", "OK")
    .str();
  player.variants.sendOnDialogRequest(dialog);
}

/** Password Door: standard door fields with the password in the id slot. */
export class PasswordDoorTile extends DoorTile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TILE_FLAG_PASSWORD_DOOR;
    this.data.door = { label: "Password Door", destination: "", id: "", password: "" };
    return true;
  }

  public override serializedFlags(flags: number): number {
    return super.serializedFlags(flags | TILE_FLAG_PASSWORD_DOOR);
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(this.extraType);
    const label = this.data.door?.label || getItem(this.data.fg)?.name || "Password Door";
    buffer.writeString(label);
    buffer.writeU8(this.data.flags & TileFlags.PUBLIC ? 0x0 : 0x8);
  }
}

registerDialog("password_reply", async (player, action) => {
  if (!action.contains("tilex") || !action.contains("tiley")) return;
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;

  const centerX = block.x * 32 + 16;
  const centerY = block.y * 32 + 16;
  if (Math.hypot(player.state.x - centerX, player.state.y - centerY) > 64) {
    player.sendTextBubble("The door can't hear me say the password from this distance.", false);
    return;
  }

  if (!block.door || !isPasswordDoorTile(block)) {
    player.sendTextBubble("I was looking at something but now it's gone.  Magic is real!", false);
    return;
  }

  if (!action.contains("password")) return;
  const input = action.get("password");
  const expected = block.door.password ?? "";
  if (input.toLowerCase() !== expected.toLowerCase()) {
    player.sendTextBubble("`4Wrong password!``", false);
    return;
  }

  const destination = block.door.destination ?? "";
  const [rawWorld, rawId] = destination.split(":");
  const worldName = rawWorld?.trim() ?? "";
  const doorId = rawId?.trim() ?? "";
  if (!worldName && !doorId) {
    player.sendTextBubble("`2The door opens! But nothing is behind it.``", false);
    return;
  }

  player.sendTextBubble("`2The door opens!``", false);
  player.variants.sendOnSetFreezeState(player.netID, true);
  await travelThroughDoor(player, world, worldName ? destination : `:${doorId}`);
});
