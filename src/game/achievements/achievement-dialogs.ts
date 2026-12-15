import type { Player } from "../player";
import { ACHIEVEMENT_BLOCK_ICON_ID, type AchievementDefinition } from "./achievements-data";
import { achievementManager } from "./achievement-manager";

/** Whether the player may etch an achievement block in this world. */
export function canEtchAchievementBlock(player: Player): boolean {
  if (player.isModerator) return true;
  const ownerId = player.world?.getOwnerPlayerId();
  return ownerId !== undefined && ownerId === player.playerId;
}

/** `ClientDialog::OnRequestAchievementList`: the `alist` dialog from the wrench menu. */
export function achievementListDialog(player: Player): string {
  let dialog = "set_default_color|`o\n";
  dialog += `add_label_with_icon|small|${player.tankIDName}'s Achievements|left|${ACHIEVEMENT_BLOCK_ICON_ID}|\n`;
  dialog += "add_spacer|small|\n";

  for (const row of achievementManager.listRows(player)) {
    dialog += `add_achieve|${row.text}|${row.progress}|left|${row.id}\n`;
  }

  dialog += "add_spacer|small|\nend_dialog|alist||Back|\n";
  return dialog;
}

/** `ClientDialog::OnRequestDialogAchievementEdit`: choose an earned achievement to etch. */
export function achievementEditDialog(player: Player, tileX: number, tileY: number, itemId: number, itemName: string): string {
  const earned: AchievementDefinition[] = achievementManager.unlockedFor(player);
  let dialog = "set_default_color|`o\n";
  dialog += `add_label_with_icon|big|\`w${itemName}\`\`|left|${itemId}|\n`;
  dialog += "add_textbox|Which design do you want to etch into the block? (Tap the icon)|left|\n";

  if (earned.length === 0) {
    dialog += "add_spacer|small|\nadd_textbox|(`4Oops, you haven't earned any achievements yet, come back later!``)|left|\n";
  } else {
    for (const def of earned) {
      dialog += `add_achieve_button|${def.name}|Earned for ${def.hint}|left|${def.id}\n`;
    }
  }

  dialog += `embed_data|tilex|${tileX}\nembed_data|tiley|${tileY}\n`;
  dialog += "end_dialog|achieve_reply|Cancel|Clear It|\n";
  return dialog;
}
