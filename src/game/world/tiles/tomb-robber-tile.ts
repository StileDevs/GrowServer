import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { logger } from "../../../utils/logger";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, ITEM_ID, TileExtraTypes, TileFlags } from "../constants";
import type { TileData, TombRobberData } from "../types";
import { sendAdventureDocs } from "../adventure-docs";
import { isModOrSMod, playerHasAccessToEdit, swearFilter } from "./tile-helpers";

const TOMB_ROBBER_ACTION = ActionTypes.TOMB_ROBBER;
const TOMB_ROBBER_ITEM = ITEM_ID.TOMB_ROBBER;

const FLAG_FRIENDLY = 0x01;
const FLAG_PLACE_IDOL = 0x02;
const FLAG_REMOVE_IDOL = 0x04;
const FLAG_ONE_USE = 0x08;
const FLAG_OPEN_TOMB = 0x10;
const FLAG_SHUT_TOMB = 0x20;

const ADVENTURE_SYMBOLS = new Set(["R", "K", "I", "G", "B", "T", "P"]);

const SMALLTEXT_ITEMS =
  "add_smalltext|Below, enter Adventure Item Symbols (R,K,I,G,B,T,P) for the items the robber will take from the player. You can put multiples of the same item.|left|\n";
const SMALLTEXT_FRIENDLY =
  "add_smalltext|A Friendly robber will only steal and trigger effects if you have all the items it wants. A message tells the player what it wants.|left|\n";
const SMALLTEXT_ONE_USE =
  "add_smalltext|One Use robbers will only work once per adventure, but triggering another One Use robber will re-activate them.|left|\n";
const SMALLTEXT_IDOL =
  "add_smalltext|When the robber steals, it can also activate all Idol Gates in the world. Check both Place and Remove to make it toggle the gates.|left|\n";
const SMALLTEXT_TOMB =
  "add_smalltext|When the robber steals, it can also activate or de-activate all Tomb Gates in the world. Check both Open and Shut to make it toggle the gates.|left|\n";

function tombRobberState(data: TileData): TombRobberData {
  if (!data.tombRobber) data.tombRobber = { name: "", items: "", flags: 0 };
  return data.tombRobber;
}

async function canEditRobber(player: Player, world: Player["world"], block: TileData): Promise<boolean> {
  if (!world) return false;
  return (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
}

function checkbox(name: string, label: string, selected: boolean): string {
  return `add_checkbox|${name}|${label}|${selected ? 1 : 0}|\n`;
}

function sendRobberDialog(player: Player, tile: TileData): void {
  const meta = getItem(tile.fg);
  const state = tombRobberState(tile);
  const flags = state.flags ?? 0;
  const baseName = meta?.name ?? "Tomb Robber";

  const dialog =
    "set_default_color|`o\nadd_label_with_icon|big|`w" +
    baseName +
    "``|left|" +
    tile.fg +
    "|\nembed_data|tilex|" +
    tile.x +
    "\nembed_data|tiley|" +
    tile.y +
    "\n" +
    `add_text_input|nameEnter|Name|${state.name ?? ""}|20|\n` +
    "add_spacer|small|\n" +
    SMALLTEXT_ITEMS +
    `add_text_input|items|Items taken|${state.items ?? ""}|20|\n` +
    checkbox("chk_friend", "Friendly", (flags & FLAG_FRIENDLY) !== 0) +
    SMALLTEXT_FRIENDLY +
    checkbox("chk_oneuse", "One Use", (flags & FLAG_ONE_USE) !== 0) +
    SMALLTEXT_ONE_USE +
    checkbox("chk_place_idol", "Place Adventure Idol", (flags & FLAG_PLACE_IDOL) !== 0) +
    checkbox("chk_remove_idol", "Remove Adventure Idol", (flags & FLAG_REMOVE_IDOL) !== 0) +
    SMALLTEXT_IDOL +
    checkbox("chk_open_tomb", "Open Tomb Gates", (flags & FLAG_OPEN_TOMB) !== 0) +
    checkbox("chk_shut_tomb", "Shut Tomb Gates", (flags & FLAG_SHUT_TOMB) !== 0) +
    SMALLTEXT_TOMB +
    "add_spacer|small|\n" +
    "add_button|advdocs|How To Use Adventure Items|noflags|0|0|\n" +
    "end_dialog|tombrob|Cancel|Update|\n";

  player.variants.sendOnDialogRequest(dialog);
}

/**
 * Tomb Robber. Extra data: type 0x3b, items string, name string, flag byte.
 */
export class TombRobberTile extends Tile {
  public extraType = TileExtraTypes.TOMB_ROBBER;

  public get state(): TombRobberData {
    return tombRobberState(this.data);
  }

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.tombRobber = { name: "", items: "", flags: 0 };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.tombRobber;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (this.data.fg !== TOMB_ROBBER_ITEM && getItem(this.data.fg)?.type !== TOMB_ROBBER_ACTION) return false;
    if (!(await canEditRobber(player, this.world, this.data))) return false;
    sendRobberDialog(player, this.data);
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const state = this.state;
    buffer.writeU8(this.extraType);
    buffer.writeString(state.items ?? "");
    buffer.writeString(state.name ?? "");
    buffer.writeU8((state.flags ?? 0) & 0xff);
  }
}

function setFlagIfChanged(state: TombRobberData, bit: number, selected: boolean): void {
  const current = ((state.flags ?? 0) & bit) !== 0;
  if (current === selected) return;
  state.flags = (state.flags ?? 0) ^ bit;
}

registerDialog("tombrob", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;

  if (!(await canEditRobber(player, world, block))) return;

  if (block.fg !== TOMB_ROBBER_ITEM || !block.tombRobber) {
    player.sendTextBubble("Huh? The Tomb Robber is gone!", false);
    return;
  }

  const state = tombRobberState(block);
  const clicked = action.get("buttonClicked");
  if (clicked === "advdocs") {
    sendAdventureDocs(player, 0, 0);
    return;
  }

  let changed = false;
  const changes: string[] = [];

  if (action.contains("nameEnter")) {
    const newName = swearFilter(action.get("nameEnter").slice(0, 20));
    if (newName !== (state.name ?? "")) {
      state.name = newName;
      changes.push(`[name: ${newName}]`);
      changed = true;
    }
  }

  if (action.contains("items")) {
    const newItems = action.get("items").slice(0, 20).toUpperCase();
    for (const char of newItems) {
      if (ADVENTURE_SYMBOLS.has(char)) continue;
      if (changed) world.markDirty();
      player.sendTextBubble(`"${char}" is not a valid Adventure Item Symbol!`, false);
      return;
    }
    if (newItems !== (state.items ?? "")) {
      state.items = newItems;
      changes.push(`[items: ${newItems}]`);
      changed = true;
    }
  }

  setFlagIfChanged(state, FLAG_FRIENDLY, action.getInt("chk_friend", 0, 0) === 1);
  setFlagIfChanged(state, FLAG_ONE_USE, action.getInt("chk_oneuse", 0, 0) === 1);
  setFlagIfChanged(state, FLAG_PLACE_IDOL, action.getInt("chk_place_idol", 0, 0) === 1);
  setFlagIfChanged(state, FLAG_REMOVE_IDOL, action.getInt("chk_remove_idol", 0, 0) === 1);
  setFlagIfChanged(state, FLAG_OPEN_TOMB, action.getInt("chk_open_tomb", 0, 0) === 1);
  setFlagIfChanged(state, FLAG_SHUT_TOMB, action.getInt("chk_shut_tomb", 0, 0) === 1);

  player.sendTextBubble("Robber ready to rob!", false);
  if (changed) world.markDirty();
  if (changes.length > 0) {
    logger.info(
      { playerId: player.playerId, player: player.displayName, world: world.name, changes: changes.join(" ") },
      "tomb robber updated",
    );
  }
});
