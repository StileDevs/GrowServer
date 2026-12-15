import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { Tile } from "../tile";
import { ActionTypes, TileExtraTypes, TileFlags } from "../constants";
import { achievementEditDialog, canEtchAchievementBlock } from "../../achievements/achievement-dialogs";
import { achievementManager } from "../../achievements/achievement-manager";
import { CLEARED_ACHIEVEMENT_ID } from "../../achievements/achievements-data";

/**
 * Achievement Block. Extra data: u8 extra type, u32 owner id, u8 etched
 * achievement id. `0x7f` clears the etched achievement.
 */
export class AchievementBlockTile extends Tile {
  public extraType = TileExtraTypes.ACHIEVEMENT;

  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.achievementBlock = { achievementId: CLEARED_ACHIEVEMENT_ID };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.achievementBlock;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) return false;
    const itemMeta = getItem(this.data.fg);
    if (!itemMeta) return false;
    if (!canEtchAchievementBlock(player)) {
      player.sendTextBubble(
        "An `5Achievement Block`` can only be etched by the owner of this world. (Requires `5World Lock``)",
        true,
      );
      return true;
    }
    await player.achievements.ensureLoaded();
    const dialog = achievementEditDialog(player, this.data.x, this.data.y, this.data.fg, itemMeta.name ?? "Achievement Block");
    player.variants.sendOnDialogRequest(dialog);
    return true;
  }

  public override serialize(buffer: ExtendBuffer): void {
    buffer.writeU8(this.extraType);
    buffer.writeU32(0xffffffff);
    buffer.writeU8(this.data.achievementBlock?.achievementId ?? CLEARED_ACHIEVEMENT_ID);
  }
}

registerDialog("achieve_reply", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) {
    player.sendTextBubble("I was looking at something but now it's gone.  Magic is real!", true);
    return;
  }

  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.ACHIEVEMENT) {
    player.sendTextBubble("I was looking at something but now it's gone.  Magic is real!", true);
    return;
  }

  if (!canEtchAchievementBlock(player)) {
    player.sendTextBubble("Only the owner of the `$World Lock`` can etch these blocks.", true);
    return;
  }

  const button = action.get("buttonClicked").trim();
  if (button === "Cancel") return;

  await player.achievements.ensureLoaded();
  if (button === "Clear It" || button === String(CLEARED_ACHIEVEMENT_ID)) {
    block.achievementBlock = { achievementId: CLEARED_ACHIEVEMENT_ID };
    new AchievementBlockTile(world, block).tileUpdate();
    world.markDirty();
    player.sendTextBubble("`5Achievement Block`` cleared.", true);
    return;
  }

  const achievementId = Number.parseInt(button, 10);
  const def = Number.isNaN(achievementId) ? undefined : achievementManager.byId(achievementId);
  if (!def || !achievementManager.isUnlocked(player, def)) return;

  block.achievementBlock = { achievementId: def.id };
  new AchievementBlockTile(world, block).tileUpdate();
  world.markDirty();
  player.sendTextBubble("Block etched.", true);
});
