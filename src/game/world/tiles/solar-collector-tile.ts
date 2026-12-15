import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, TileExtraTypes, TileFlags } from "../constants";
import type { TileData } from "../types";
import { playerHasAccessToEdit } from "./tile-helpers";

export const SOLAR_SPLICE_BIT = 0x08;
export const SOLAR_PLANT_BIT = 0x10;
/** Both growth boosts are enabled when a Solar Collector is placed. */
export const SOLAR_DEFAULT_FLAGS = SOLAR_SPLICE_BIT | SOLAR_PLANT_BIT;

export interface SolarData {
  flags: number;
  charge: number;
  lastChargeAt: number;
}

function solarState(data: TileData): SolarData {
  if (!data.solar) data.solar = { flags: SOLAR_DEFAULT_FLAGS, charge: 0, lastChargeAt: Date.now() };
  return data.solar;
}

/**
 * Accumulates charge using the official TileExtra::GetGrowth algorithm for
 * solar collectors: whole elapsed seconds are added to `charge` and the
 * sub-second remainder is preserved in `lastChargeAt`.
 */
export function collectSolarCharge(data: TileData, now = Date.now()): number {
  const state = solarState(data);
  const elapsedMs = Math.max(0, now - state.lastChargeAt);
  const seconds = Math.floor(elapsedMs / 1000);
  state.lastChargeAt = now - (elapsedMs % 1000);
  if (seconds > 0) state.charge = (state.charge + seconds) >>> 0;
  return state.charge;
}

/** Solar Collector. Extra: u8 extra type, u8 flags (+9), u32 charge (+0x2c). */
export class SolarCollectorTile extends Tile {
  public extraType = TileExtraTypes.SOLAR;

  public get state(): SolarData {
    return solarState(this.data);
  }

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.solar = { flags: SOLAR_DEFAULT_FLAGS, charge: 0, lastChargeAt: Date.now() };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.solar;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await playerHasAccessToEdit(this.world, player, this.data))) return false;

    const meta = getItem(this.data.fg);
    const state = this.state;
    const splice = (state.flags & SOLAR_SPLICE_BIT) !== 0 ? 1 : 0;
    const plant = (state.flags & SOLAR_PLANT_BIT) !== 0 ? 1 : 0;
    const itemId = meta?.id ?? this.data.fg;

    const dialog =
      "set_default_color|`o\nadd_label_with_icon|big|`wSolar Collector``|left|" +
      itemId +
      "|\nadd_spacer|small|\nembed_data|tilex|" +
      this.data.x +
      "\nembed_data|tiley|" +
      this.data.y +
      "\n" +
      `add_checkbox|chk_splice|Speeds growth when splicing|${splice}\n` +
      `add_checkbox|chk_plant|Speeds growth when planting|${plant}\n` +
      "end_dialog|solar|Close|Update|\n";

    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const state = this.state;
    collectSolarCharge(this.data);
    buffer.writeU8(this.extraType);
    buffer.writeU8(state.flags & 0xff);
    buffer.writeU32(state.charge >>> 0);
  }
}

registerDialog("solar", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.SOLAR) return;
  if (!(await playerHasAccessToEdit(world, player, block))) return;

  const state = solarState(block);
  const oldFlags = state.flags & 0xff;
  const splice = action.getInt("chk_splice", 0, 0) !== 0;
  const plant = action.getInt("chk_plant", 0, 0) !== 0;
  const spliceFlag = splice ? SOLAR_SPLICE_BIT : 0;
  let newFlags: number;
  let message = "";

  if (!plant) {
    // official quirk: the "nothing enabled" state only changes when the
    // splice checkbox differs from whether either boost was already active
    if (splice === ((oldFlags & 0x18) !== 0)) return;
    newFlags = spliceFlag;
    if (!splice) message = "Solar Collector disabled.";
    else message = "Solar Collector now works when splicing.";
  } else {
    newFlags = spliceFlag | SOLAR_PLANT_BIT;
    if (!splice) message = "Solar Collector now works when planting.";
    else message = "Solar Collector now works when splicing and planting.";
  }

  state.flags = newFlags;
  player.sendTextBubble(message, false);
  new SolarCollectorTile(world, block).tileUpdate();
  world.markDirty();
});
