import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, ITEM_ID, TileFlags } from "../constants";
import { isMutedOrTaped, isModOrSMod, playerHasAccessToEdit, stripColorCodes, stripDangerousFromChat, swearFilter } from "./tile-helpers";

/** Whether the player wants their mail text hidden from other readers. */
function readsPersonalSettingHidden(player: Player): boolean {
  return (player.settingsFlags & 4) !== 0;
}

/**
 * Mailboxes (Mailbox, Blue Mailbox, Hacker's Dialog, Message in a Bottle).
 * Client-facing extra data is the compact SIGN_LIKE payload.
 */
export class MailboxTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.mailbox = { letters: [] };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.mailbox;
  }

  public get letters() {
    if (!this.data.mailbox) this.data.mailbox = { letters: [] };
    return this.data.mailbox.letters;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const meta = getItem(this.data.fg);
    const letters = this.letters;
    const editor = (await playerHasAccessToEdit(this.world, player, this.data)) || isModOrSMod(player);

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addLabelWithIcon(`\`w${meta?.name ?? "Mailbox"}\`\``, this.data.fg, "big")
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y);

    if (!editor) {
      if (letters.length >= 20) {
        dialog.addTextBox(`This mailbox already has \`w${letters.length}\`\` letters in it.  Try again later.`);
      } else {
        const own = letters.filter((letter) => letter.senderId === player.playerId).length;
        if (own >= 3) {
          dialog.addTextBox(`You've already crammed \`w${own}\`\` of your letters into the mailbox, better wait.`);
        } else {
          const ownMailbox = this.world.getTileOwnerPlayerId(this.data) === player.playerId;
          dialog.raw(
            ownMailbox
              ? "add_textbox|Write a letter to yourself?|left|\nadd_text_input|sign_text|||128|\nadd_spacer|small|\nadd_button|send|`2Send Letter``|noflags|0|0|\n"
              : "add_textbox|Want to leave a message for the owner?|left|\nadd_text_input|sign_text|||128|\nadd_spacer|small|\nadd_button|send|`2Send Letter``|noflags|0|0|\n",
          );
        }
      }
    } else if (letters.length === 0) {
      dialog.addTextBox("Your mailbox is currently empty.");
    } else {
      const plural = letters.length > 1 ? "s" : "";
      dialog.addTextBox(`You have \`w${letters.length}\`\` letter${plural}:`);
      dialog.addSpacer("small");
      for (const letter of letters) {
        const hidden = readsPersonalSettingHidden(player) ? "`#(text hidden due to personal settings)``" : letter.text;
        dialog.raw(
          `add_label_with_icon|small|\`#"${letter.senderName}" - \`w${hidden}\`\`|left|${ITEM_ID.LETTER}|\nadd_spacer|small|\n`,
        );
      }
      dialog.addSpacer("small").addButton("clear", "`4Empty Mailbox``");
    }

    if (editor) {
      if (letters.length < 20) {
        const ownMailbox = this.world.getTileOwnerPlayerId(this.data) === player.playerId;
        dialog.raw(
          ownMailbox
            ? "add_textbox|Write a letter to yourself?|left|\nadd_text_input|sign_text|||128|\nadd_spacer|small|\nadd_button|send|`2Send Letter``|noflags|0|0|\n"
            : "add_textbox|Want to leave a message for the owner?|left|\nadd_text_input|sign_text|||128|\nadd_spacer|small|\nadd_button|send|`2Send Letter``|noflags|0|0|\n",
        );
      } else {
        dialog.addTextBox(`This mailbox already has \`w${letters.length}\`\` letters in it, can't add more until you clear them.`);
      }
    }

    dialog.endDialog("mailbox_edit", "Cancel", "");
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

registerDialog("mailbox_edit", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.MAILBOX) {
    player.sendTextBubble("Huh? The mailbox is gone!", true);
    return;
  }

  const tile = new MailboxTile(world, block);
  const clicked = action.get("buttonClicked");
  if (clicked === "Cancel" || clicked === "__close__") return;

  if (clicked === "clear") {
    const allowed = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
    if (!allowed) {
      player.sendTextBubble("You can't figure out how to open it.", true);
      return;
    }
    tile.letters.length = 0;
    player.sendTextBubble("`2Mailbox emptied.``", true);
    player.sendSfx("audio/page_turn.wav");
    block.flags &= ~TileFlags.OPEN;
    tile.tileUpdate();
    world.markDirty();
    return;
  }

  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", true);
    return;
  }

  const raw = action.get("sign_text");
  const clean = stripColorCodes(stripDangerousFromChat(raw, 0));
  if (clean.length < 3) {
    player.sendTextBubble("That's not interesting enough to mail.", true);
    return;
  }
  if (clean.length > 200) {
    player.sendTextBubble("Sent way too large letter?", true);
    return;
  }

  const letters = tile.letters;
  if (letters.length >= 20) {
    player.sendTextBubble("You aren't able to fit another letter inside, it's jammed full.", true);
    return;
  }

  const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
  const mine = letters.filter((letter) => letter.senderId === player.playerId).length;
  if (!editor && mine >= 3) {
    player.sendTextBubble("Don't flood the mailbox.", true);
    return;
  }

  const text = swearFilter(clean);
  letters.push({
    senderId: player.playerId,
    senderName: player.displayName || player.tankIDName,
    text,
    createdAt: Date.now(),
  });

  player.sendTextBubble("`2You place your letter in the mailbox.``", true);
  player.sendSfx("audio/page_turn.wav");
  if (letters.length === 1) {
    block.flags |= TileFlags.OPEN;
    tile.tileUpdate();
  }
  world.markDirty();
});
