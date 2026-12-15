import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, ITEM_ID, LockPermission, TileExtraTypes, TileFlags } from "../constants";
import type { TileData } from "../types";
import type { World } from "../world";

function spotlightState(data: TileData): { ownerId?: number; ownerPlayerId?: number } {
  if (!data.spotlight) data.spotlight = { ownerId: 0 };
  return data.spotlight;
}

function findOwner(world: { players: Player[] }, ownerId: number | undefined): Player | undefined {
  if (!ownerId) return undefined;
  return world.players.find((candidate) => candidate.netID === ownerId);
}

function isLitBySpotlight(world: World, netID: number): boolean {
  return world.data.blocks.some((block) => block.fg === ITEM_ID.SPOTLIGHT && block.spotlight?.ownerId === netID);
}

function releaseOwner(world: World, ownerId: number | undefined): void {
  if (!ownerId || isLitBySpotlight(world, ownerId)) return;
  findOwner(world, ownerId)?.playMods.remove("spotlight");
}

/**
 * Spotlight. Extra data from the official server is just the extra type byte;
 * the owner lives in the server-side tile extra (+0xc, netID of the lit player).
 */
export class SpotlightTile extends Tile {
  public extraType = TileExtraTypes.SPOTLIGHT;

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.spotlight = { ownerId: 0 };
    this.world.markDirty();
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    const owner = spotlightState(this.data).ownerId;
    await super.onDestroy(player);
    delete this.data.spotlight;
    releaseOwner(this.world, owner);
    this.world.markDirty();
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) return false;

    const owner = findOwner(this.world, spotlightState(this.data).ownerId);
    const itemId = String(this.data.fg);
    let dialog =
      "set_default_color|`o\nadd_label_with_icon|big|`wShine the Spotlight!``|left|" +
      itemId +
      "|\nadd_spacer|small|\nembed_data|tilex|" +
      this.data.x +
      "\nembed_data|tiley|" +
      this.data.y +
      "\n";

    if (!owner) {
      dialog += "add_textbox|The light is currently off.|left|\n";
    } else {
      // the official server omits the newline after this line (".|left|n")
      dialog += "add_textbox|The light is shining on " + owner.displayName + ".|left|n";
    }

    dialog += "add_spacer|small|\nadd_player_picker|playerNetID|`wChoose a ";
    dialog += owner
      ? "new star``|\nadd_button|off|Turn it off|noflags|0|0|\n"
      : "superstar``|\n";
    dialog += "end_dialog|spotlight|Nevermind||\n";

    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  public override serializedFlags(flags: number): number {
    return flags | TileFlags.TILEEXTRA;
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(this.extraType);
  }
}

registerDialog("spotlight", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.SPOTLIGHT) return;
  if (!(await world.hasTilePermission(player, block, LockPermission.BUILD))) return;

  const state = spotlightState(block);
  const clicked = action.get("buttonClicked");

  if (clicked === "off") {
    const previousOwnerId = state.ownerId;
    state.ownerId = 0;
    delete state.ownerPlayerId;
    releaseOwner(world, previousOwnerId);
    player.sendTextBubble("Lights out!", false);
    world.markDirty();
    return;
  }

  const picked = action.getInt("playerNetID", 0, -1);
  if (picked < 0 || action.get("playerNetID") === "") return;
  const pickedPlayer = world.players.find((candidate) => candidate.netID === picked);
  if (!pickedPlayer) return;

  const previousOwnerId = state.ownerId;
  state.ownerId = pickedPlayer.netID;
  state.ownerPlayerId = pickedPlayer.playerId;
  releaseOwner(world, previousOwnerId);

  // a player can only be lit by one spotlight at a time
  for (const other of world.data.blocks) {
    if (other === block || other.fg !== ITEM_ID.SPOTLIGHT) continue;
    if (other.spotlight?.ownerId === pickedPlayer.netID) {
      other.spotlight.ownerId = 0;
      delete other.spotlight.ownerPlayerId;
    }
  }

  pickedPlayer.playMods.add("spotlight");
  pickedPlayer.playMods.refresh();

  player.sendTextBubble(`You shine the light on ${pickedPlayer === player ? "yourself" : pickedPlayer.displayName}!`, false);
  world.markDirty();
});
