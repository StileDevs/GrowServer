import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { logger } from "../../../utils/logger";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, TileFlags } from "../constants";
import type { World } from "../world";
import type { BulletinEntry, TileData } from "../types";
import { isMutedOrTaped, isModOrSMod, playerHasAccessToEdit, stripColorCodes, stripDangerousFromChat, swearFilter } from "./tile-helpers";

const RETINAL_SCAN_REPOSITORY = 4472;
/** Board flag bit: only the owner may add posts. */
const BULLETIN_PRIVATE = 0x08;
/** Board flag bit: hide author names. */
const BULLETIN_HIDE_NAMES = 0x10;
const MAX_ENTRIES = 20;

function readsHiddenText(player: Player): boolean {
  return (player.settingsFlags & 4) !== 0;
}

function boardEntries(data: TileData): BulletinEntry[] {
  if (!data.bulletin) data.bulletin = { entries: [], nextId: 1 };
  return data.bulletin.entries;
}

function boardFlags(data: TileData): number {
  return data.counter ?? 0;
}

function setBoardFlags(data: TileData, flags: number): void {
  data.counter = flags & 0xff;
}

/** Bulletin boards (Bulletin Board, Guestbook, Scroll Bulletin, Retinal Scan Repository). */
export class BulletinTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.bulletin = { entries: [], nextId: 1 };
    this.data.counter = 0;
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    await super.onDestroy(player);
    delete this.data.bulletin;
    delete this.data.counter;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const meta = getItem(this.data.fg);
    const name = meta?.name ?? "Bulletin Board";
    const entries = boardEntries(this.data);
    const flags = boardFlags(this.data);
    const editor = (await playerHasAccessToEdit(this.world, player, this.data)) || isModOrSMod(player);

    if (this.data.fg === RETINAL_SCAN_REPOSITORY && player.playMods.has("zombie")) {
      const denied = new DialogBuilder()
        .defaultColor("`o")
        .addLabelWithIcon(`\`w${name}\`\``, this.data.fg, "big")
        .embed("tilex", this.data.x)
        .embed("tiley", this.data.y)
        .addTextBox("Your dead zombie eyes can't pass the retinal scan!")
        .endDialog("bulletin_edit", "Cancel", editor ? "OK" : "")
        .str();
      player.variants.sendOnDialogRequest(denied);
      return true;
    }

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addLabelWithIcon(`\`w${name}\`\``, this.data.fg, "big")
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y);

    if (entries.length === 0) {
      dialog.addSpacer("small").addTextBox(`The ${name} is empty.`);
    } else {
      dialog.addSpacer("small");
      const hiddenText = readsHiddenText(player);
      const hideNames = (flags & BULLETIN_HIDE_NAMES) !== 0;
      entries.forEach((entry, index) => {
        const author = hideNames && !editor ? "Anonymous" : entry.authorName;
        const text = hiddenText ? "`#(text hidden due to personal settings)``" : `\`2${entry.text}\`\``;
        if (editor) {
          dialog.raw(`add_label_with_icon_button|small|\`w${author}: \`\`${text}|left|${this.data.fg}|edit${index}|\n`);
        } else {
          dialog.raw(`add_label|small|${text}|left|\n`);
        }
      });
    }

    if (editor) {
      dialog
        .addSpacer("small")
        .addLabelWithIcon("`wOwner Options", this.data.fg, "big")
        .addSpacer("small")
        .addCheckbox("checkbox_locked", "Public can add", flags & BULLETIN_PRIVATE ? "not_selected" : "selected")
        .addCheckbox("checkbox_hide", "Hide names", flags & BULLETIN_HIDE_NAMES ? "selected" : "not_selected")
        .addTextBox("Uncheck `5Hide names`` to enable individual comment removal options.")
        .addSpacer("small")
        .addTextBox("To remove an individual comment, click the icon to the left of it.")
        .addSpacer("small");
    }

    const ownPosts = entries.filter((entry) => entry.authorId === player.playerId).length;
    if (!editor && (flags & BULLETIN_PRIVATE) !== 0) {
      // private boards do not show the add input to visitors
    } else if (!editor && ownPosts >= 3) {
      dialog.addTextBox(`You already have \`w${ownPosts}\`\` posts up, take a break!`);
    } else if (entries.length < MAX_ENTRIES) {
      dialog.raw("add_textbox|Add to conversation?|left|\nadd_text_input|sign_text|||128|\nadd_spacer|small|\nadd_button|send|`2Add``|noflags|0|0|\n");
    }

    if (editor) {
      dialog.raw("add_spacer|small|\nadd_button|clear|`4Clear Board``|noflags|0|0|\n");
    }

    dialog.endDialog("bulletin_edit", "Cancel", editor ? "OK" : "");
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

function showRemoveBulletinDialog(player: Player, world: World, block: TileData, index: number, fg: number): void {
  const entries = boardEntries(block);
  if (index < 0 || index >= entries.length) {
    player.sendTextBubble("Can't remove that, it's not there anymore!", true);
    return;
  }
  const entry = entries[index]!;
  const dialog = new DialogBuilder()
    .defaultColor("`o")
    .raw(`add_label_with_icon|small|Remove\`\` "\`w${entry.authorName}"\`\` from your board?|left|${fg}|\n`)
    .embed("tilex", block.x)
    .embed("tiley", block.y)
    .embed("delete_index", index)
    .endDialog("remove_bulletin", "Cancel", "OK")
    .str();
  player.variants.sendOnDialogRequest(dialog);
}

registerDialog("bulletin_edit", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.BULLETIN) return;

  const tile = new BulletinTile(world, block);
  const clicked = action.get("buttonClicked");
  if (clicked === "Cancel" || clicked === "__close__") return;

  const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
  if (!editor && (boardFlags(block) & BULLETIN_PRIVATE) !== 0) {
    player.sendTextBubble("The board was just set to private!", true);
    return;
  }

  if (editor) {
    let flags = boardFlags(block);
    if (action.getInt("checkbox_locked", 0, 0) === 0) flags |= BULLETIN_PRIVATE;
    else flags &= ~BULLETIN_PRIVATE;
    if (action.getInt("checkbox_hide", 0, 0) === 1) flags |= BULLETIN_HIDE_NAMES;
    else flags &= ~BULLETIN_HIDE_NAMES;
    setBoardFlags(block, flags);
  }

  if (clicked === "clear") {
    if (!editor) {
      player.sendTextBubble("It's not yours, don't do that!", true);
      return;
    }
    block.bulletin = { entries: [], nextId: block.bulletin?.nextId ?? 1 };
    player.sendTextBubble("`2Text cleared.``", true);
    player.sendSfx("audio/page_turn.wav");
    tile.tileUpdate();
    world.markDirty();
    return;
  }

  if (clicked.startsWith("edit")) {
    if (!editor) {
      logger.info({ player: player.displayName, world: world.name }, "player tried to remove bulletin entry without access");
      return;
    }
    const index = Number.parseInt(clicked.slice(4), 10);
    showRemoveBulletinDialog(player, world, block, Number.isNaN(index) ? -1 : index, block.fg);
    return;
  }

  if (clicked !== "send" && clicked !== "OK") {
    // checkboxes were saved above; closing without posting is allowed
    if (editor) {
      tile.tileUpdate();
      world.markDirty();
    }
    return;
  }

  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", true);
    return;
  }

  const raw = action.get("sign_text");
  if (!raw) {
    player.sendTextBubble("That's not interesting enough to post.", true);
    return;
  }

  const clean = stripColorCodes(stripDangerousFromChat(raw, 1));
  if (clean.length < 3) {
    player.sendTextBubble("That's not interesting enough to post.", true);
    return;
  }
  if (clean.length >= 201) {
    player.sendTextBubble("Sent way too large bulletin?", true);
    logger.warn({ player: player.displayName, length: clean.length }, "suspicious bulletin length rejected");
    return;
  }

  const entries = boardEntries(block);
  while (entries.length >= MAX_ENTRIES) entries.shift();

  const ownPosts = entries.filter((entry) => entry.authorId === player.playerId).length;
  if (!editor && ownPosts >= 3) {
    player.sendTextBubble("Don't flood the board.", true);
    return;
  }

  const nextId = block.bulletin?.nextId ?? 1;
  entries.push({
    id: nextId,
    authorId: player.playerId,
    authorName: player.displayName || player.tankIDName,
    text: swearFilter(clean),
    createdAt: Date.now(),
  });
  if (block.bulletin) block.bulletin.nextId = nextId + 1;

  player.sendTextBubble("`2Bulletin posted.``", true);
  player.sendSfx("audio/page_turn.wav");
  tile.tileUpdate();
  world.markDirty();
});

registerDialog("remove_bulletin", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.BULLETIN) return;

  const clicked = action.get("buttonClicked");
  if (clicked === "Cancel" || clicked === "__close__") return;

  const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
  if (!editor) {
    logger.info({ player: player.displayName, world: world.name }, "player tried to remove bulletin entry without access");
    return;
  }

  const entries = boardEntries(block);
  const index = action.getInt("delete_index", 0, -1);
  if (index < 0 || index >= entries.length) {
    player.sendTextBubble("Can't remove that, it's not there anymore!", true);
    return;
  }

  entries.splice(index, 1);
  player.sendTextBubble("`2Bulletin removed.``", true);
  player.sendSfx("audio/page_turn.wav");
  new BulletinTile(world, block).tileUpdate();
  world.markDirty();
});
