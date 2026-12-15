import { DialogBuilder } from "../../utils/dialog-builder";
import type { Player } from "../player";
import { registerDialog } from "../network/dialog-handler";

/** Builds the personal notebook dialog from the player's saved notes. */
export function notebookDialog(player: Player): string {
  return new DialogBuilder()
    .defaultColor()
    .addLabelWithIcon("`wNotebook``", 982, "big")
    .addSmallText("Write down anything you want to remember. Your notes are private and saved on your account.")
    .addSpacer("small")
    .addInputBox("notebook_text", "", player.notebook.text, 5000)
    .endDialog("notebook_edit", "Cancel", "Save")
    .str();
}

registerDialog("notebook_edit", async (player, action) => {
  if (action.get("buttonClicked") === "Cancel") return;
  const text = action.get("notebook_text").slice(0, 5000);
  await player.notebook.save(text);
  player.variants.sendOnConsoleMessage("`2Notebook saved.``");
});
