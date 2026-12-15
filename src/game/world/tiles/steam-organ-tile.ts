import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, TileExtraTypes, TileFlags } from "../constants";
import type { TileData } from "../types";
import { playerHasAccessToEdit } from "./tile-helpers";

const INSTRUMENT_PREFIXES = [
  "add_checkbox|ins0|Silent|",
  "add_checkbox|ins1|Piano|",
  "add_checkbox|ins2|Bass|",
  "add_checkbox|ins3|Drums|",
  "add_checkbox|ins4|Sax|",
];

const NOTE_PREFIXES = [
  "add_checkbox|note0|Low B|",
  "add_checkbox|note1|    C|",
  "add_checkbox|note2|    C#/Db|",
  "add_checkbox|note3|    D|",
  "add_checkbox|note4|    D#/Eb|",
  "add_checkbox|note5|    E|",
  "add_checkbox|note6|    F|",
  "add_checkbox|note7|    F#/Gb|",
  "add_checkbox|note8|    G|",
  "add_checkbox|note9|    G#/Ab|",
  "add_checkbox|note10|    A|",
  "add_checkbox|note11|    A#/Bb|",
  "add_checkbox|note12|    B|",
  "add_checkbox|note13|Hi  C|",
  "add_checkbox|note14|    C#/Db|",
  "add_checkbox|note15|    D|",
  "add_checkbox|note16|    D#/Eb|",
  "add_checkbox|note17|    E|",
  "add_checkbox|note18|    F|",
  "add_checkbox|note19|    F#/Gb|",
  "add_checkbox|note20|    G|",
  "add_checkbox|note21|    G#/Ab|",
  "add_checkbox|note22|    A|",
  "add_checkbox|note23|    A#/Bb|",
  "add_checkbox|note24|    B|",
  "add_checkbox|note25|    C|",
];

export interface SteamOrganData {
  instrument: number;
  note: number;
}

function organState(data: TileData): SteamOrganData {
  if (!data.steamOrgan) data.steamOrgan = { instrument: 0, note: 0 };
  return data.steamOrgan;
}

/** Steam Organ. Extra: u8 extra type, u8 instrument (+0x30), u32 note (+0xc). */
export class SteamOrganTile extends Tile {
  public extraType = TileExtraTypes.STEAM_ORGAN;

  public get state(): SteamOrganData {
    return organState(this.data);
  }

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.steamOrgan = { instrument: 0, note: 0 };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.steamOrgan;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await playerHasAccessToEdit(this.world, player, this.data))) return false;

    const meta = getItem(this.data.fg);
    const state = this.state;
    const itemId = meta?.id ?? this.data.fg;

    let dialog =
      "set_default_color|`o\nadd_label_with_icon|big|`wSteam Organ``|left|" +
      itemId +
      "|\nadd_spacer|small|\nembed_data|tilex|" +
      this.data.x +
      "\nembed_data|tiley|" +
      this.data.y +
      "\n" +
      "add_textbox|Choose an instrument:|left|\n";

    for (let i = 0; i < INSTRUMENT_PREFIXES.length; i++) {
      dialog += `${INSTRUMENT_PREFIXES[i]}${state.instrument === i ? 1 : 0}\n`;
    }
    dialog += "add_spacer|small|\nadd_textbox|Choose a note to play:|left|\n";
    for (let i = 0; i < NOTE_PREFIXES.length; i++) {
      dialog += `${NOTE_PREFIXES[i]}${state.note === i ? 1 : 0}\n`;
    }
    dialog += "end_dialog|organ|Close|Update|\n";

    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    const state = this.state;
    buffer.writeU8(this.extraType);
    buffer.writeU8(state.instrument & 0xff);
    buffer.writeU32(state.note >>> 0);
  }
}

registerDialog("organ", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.STEAM_ORGAN) return;
  if (!(await playerHasAccessToEdit(world, player, block))) return;

  const state = organState(block);
  let changed = false;

  for (let i = 0; i < 5; i++) {
    if (action.getInt(`ins${i}`, 0, 0) !== 0 && state.instrument !== i) {
      state.instrument = i;
      changed = true;
    }
  }
  for (let i = 0; i < 26; i++) {
    if (action.getInt(`note${i}`, 0, 0) !== 0 && state.note !== i) {
      state.note = i;
      changed = true;
    }
  }

  if (changed) {
    new SteamOrganTile(world, block).tileUpdate();
    world.markDirty();
  }
});
