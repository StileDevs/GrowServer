import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, TileFlags } from "../constants";
import type { World } from "../world";
import type { TileData } from "../types";
import { isModOrSMod, playerHasAccessToEdit } from "./tile-helpers";

const MAX_CAMERAS_PER_WORLD = 8;
const MAX_CAMERA_LOGS = 40;

export const CAMERA_SHOW_PICK = 0x10;
export const CAMERA_SHOW_DROP = 0x02;
export const CAMERA_SHOW_ENTER = 0x08;
export const CAMERA_SHOW_EXIT = 0x01;
export const CAMERA_NO_SHOW_OWNER = 0x40;
export const CAMERA_NO_SHOW_ADMIN = 0x80;
export const CAMERA_NO_SHOW_OTHER = 0x20;

export type CameraEvent = "enter" | "exit" | "pick" | "drop";

function cameraFlags(data: TileData): number {
  if (!data.camera) data.camera = { flags: 0, logs: [], nextLogId: 1 };
  return data.camera.flags;
}

function cameraLogs(data: TileData) {
  if (!data.camera) data.camera = { flags: 0, logs: [], nextLogId: 1 };
  return data.camera.logs;
}

/** Security cameras (Security Camera, Starship Security Camera, Pigeon). */
export class CameraTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    const count = this.world.data.blocks.filter((block) => getItem(block.fg)?.type === ActionTypes.SECURITY_CAMERA).length;
    if (count >= MAX_CAMERAS_PER_WORLD) {
      player.sendTextBubble("This world already has 8 `$Security Cameras``, that's the limit!", true);
      return false;
    }
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.camera = { flags: 0, logs: [], nextLogId: 1 };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.camera;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const meta = getItem(this.data.fg);
    const name = meta?.name ?? "Security Camera";
    const logs = cameraLogs(this.data);
    const flags = cameraFlags(this.data);
    const editor = (await playerHasAccessToEdit(this.world, player, this.data)) || isModOrSMod(player);

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addLabelWithIcon(`\`w${name}\`\``, this.data.fg, "big")
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y);

    if (!editor) {
      dialog.addSpacer("small").addTextBox("Camera logs can only be read by their owner!");
      dialog.endDialog("camera_edit", "", "OK");
      player.variants.sendOnDialogRequest(dialog.str());
      return true;
    }

    if (logs.length === 0) {
      dialog.addTextBox("The camera log is empty.");
    } else {
      dialog.addSpacer("small");
      for (const log of logs) {
        const author = log.authorName ?? "Unknown";
        const text = (player.settingsFlags & 4) !== 0 ? "`#(text hidden due to personal settings)``" : log.text;
        const logId = log.id ?? this.data.fg;
        dialog.raw(`add_label_with_icon|small|\`w${author}\`w ${text}\`\`|left|${logId}|\n`);
      }
    }

    dialog
      .addCheckbox("checkbox_showpick", "Show Item Taking", flags & CAMERA_SHOW_PICK ? "selected" : "not_selected")
      .addCheckbox("checkbox_itemdrop", "Show Item Dropping", flags & CAMERA_SHOW_DROP ? "selected" : "not_selected")
      .addCheckbox("checkbox_showenter", "Show People Entering", flags & CAMERA_SHOW_ENTER ? "selected" : "not_selected")
      .addCheckbox("checkbox_showexit", "Show People Exiting", flags & CAMERA_SHOW_EXIT ? "selected" : "not_selected")
      .addCheckbox("checkbox_noshowowner", "Don't Show Owner", flags & CAMERA_NO_SHOW_OWNER ? "selected" : "not_selected")
      .addCheckbox("checkbox_noshowadmin", "Don't Show Admins", flags & CAMERA_NO_SHOW_ADMIN ? "selected" : "not_selected")
      .addCheckbox("checkbox_noshowother", "Don't Show People Without Access", flags & CAMERA_NO_SHOW_OTHER ? "selected" : "not_selected");

    if (logs.length > 0) {
      dialog.addSpacer("small").addButton("clear", "`4Clear Log``");
    }

    dialog.endDialog("camera_edit", "", "OK");
    player.variants.sendOnDialogRequest(dialog.str());
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(2);
    buffer.writeString("");
    buffer.writeU32(0xffffffff);
  }
}

/** Appends a formatted event to every active camera of the world that listens to it. */
export function recordCameraEvent(world: World, player: Player, event: CameraEvent, text: string): void {
  const required =
    event === "enter"
      ? CAMERA_SHOW_ENTER
      : event === "exit"
        ? CAMERA_SHOW_EXIT
        : event === "pick"
          ? CAMERA_SHOW_PICK
          : CAMERA_SHOW_DROP;

  let changed = false;
  for (const block of world.data.blocks) {
    if (!block.camera || getItem(block.fg)?.type !== ActionTypes.SECURITY_CAMERA) continue;
    const flags = block.camera.flags;
    if (!(flags & required)) continue;

    const ownerId = world.getTileOwnerPlayerId(block);
    const isOwner = ownerId !== undefined && ownerId === player.playerId;
    const isAdmin = world.isWorldAdmin(player.playerId);
    const hasAccess = isOwner || isAdmin;
    if (!hasAccess && flags & CAMERA_NO_SHOW_OTHER) continue;
    if (isOwner && flags & CAMERA_NO_SHOW_OWNER) continue;
    if (isAdmin && flags & CAMERA_NO_SHOW_ADMIN) continue;

    const logs = cameraLogs(block);
    const nextId = block.camera.nextLogId ?? 1;
    logs.push({
      id: nextId,
      authorId: player.playerId,
      authorName: player.displayName || player.tankIDName,
      text,
      createdAt: Date.now(),
    });
    block.camera.nextLogId = nextId + 1;
    while (logs.length > MAX_CAMERA_LOGS) logs.shift();
    changed = true;
  }
  if (changed) world.markDirty();
}

registerDialog("camera_edit", async (player, action) => {
  const target = tileFromDialog(player, action);
  const world = player.world;
  if (!world) return;
  if (!target) return;
  const { block } = target;

  if (getItem(block.fg)?.type !== ActionTypes.SECURITY_CAMERA) {
    player.sendTextBubble("Huh? The camera is gone!", true);
    return;
  }

  const tile = new CameraTile(world, block);
  const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
  if (!editor) {
    player.sendTextBubble("Security cameras are private business!", true);
    return;
  }

  const data = (block.camera ??= { flags: 0, logs: [], nextLogId: 1 });
  const toggle = (key: string, bit: number) => {
    if (!action.contains(key)) return;
    if (action.getInt(key, 0, 0) === 1) data.flags |= bit;
    else data.flags &= ~bit;
  };
  toggle("checkbox_showpick", CAMERA_SHOW_PICK);
  toggle("checkbox_itemdrop", CAMERA_SHOW_DROP);
  toggle("checkbox_showenter", CAMERA_SHOW_ENTER);
  toggle("checkbox_showexit", CAMERA_SHOW_EXIT);
  toggle("checkbox_noshowowner", CAMERA_NO_SHOW_OWNER);
  toggle("checkbox_noshowadmin", CAMERA_NO_SHOW_ADMIN);
  toggle("checkbox_noshowother", CAMERA_NO_SHOW_OTHER);

  if (action.get("buttonClicked") === "clear") {
    data.logs = [];
    data.nextLogId = block.camera.nextLogId ?? 1;
    player.sendTextBubble("`2Camera log cleared.``", true);
    player.sendSfx("audio/page_turn.wav");
  }

  tile.tileUpdate();
  world.markDirty();
});
