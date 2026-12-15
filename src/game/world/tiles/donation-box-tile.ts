import type { ItemDefinition } from "grow-items";
import type { ExtendBuffer } from "../../../utils/extend-buffer";
import { DialogBuilder } from "../../../utils/dialog-builder";
import { logger } from "../../../utils/logger";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getItem } from "../../item/item-utils";
import type { Player } from "../../player";
import { Tile } from "../tile";
import { ActionTypes, BlockFlags, TileFlags } from "../constants";
import type { World } from "../world";
import type { DonationGift, TileData } from "../types";
import { isModOrSMod, isMutedOrTaped, itemName, playerHasAccessToEdit, stripColorCodes, stripDangerousFromChat, swearFilter } from "./tile-helpers";

const MAX_GIFTS = 20;
const MAX_PER_DONOR = 3;
const DEFAULT_MIN_RARITY = 2;
const WARMUP_MS = 5000;

function boxState(data: TileData) {
  if (!data.donationBox) data.donationBox = { gifts: [], minRarity: DEFAULT_MIN_RARITY };
  return data.donationBox;
}

function giftTotal(data: TileData): number {
  return boxState(data).gifts.reduce((total, gift) => total + Math.max(1, gift.count || 1), 0);
}

function displayGifts(gifts: DonationGift[], hideText: boolean): string {
  let out = "";
  for (const gift of gifts) {
    const name = itemName(gift.itemId);
    const count = Math.max(1, gift.count || 1);
    const text = hideText ? "`#(text hidden due to personal settings)``" : gift.text ? `\`w${gift.text}\`\`` : "";
    const detail = text ? ` (\`w${text}\`\`)` : "";
    out += `add_label_with_icon|small|${name}x${count}${detail} from \`w${gift.senderName}\`\`|left|${gift.itemId}|\nadd_spacer|small|\n`;
  }
  return out;
}

/** Donation boxes (Holiday Gift Box, Donation Box, Donut Donation Box). */
export class DonationBoxTile extends Tile {
  public override async onPlaceForeground(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (!(await super.onPlaceForeground(player, itemMeta))) return false;
    this.data.flags |= TileFlags.TILEEXTRA;
    this.data.donationBox = {
      gifts: [],
      minRarity: DEFAULT_MIN_RARITY,
      warmupAt: Date.now() + WARMUP_MS,
    };
    return true;
  }

  public override async onDestroy(player: Player): Promise<void> {
    const gifts = this.data.donationBox?.gifts ?? [];
    for (const gift of gifts) {
      this.world.drop(player, this.data.x * 32 + 8, this.data.y * 32 + 8, gift.itemId, Math.max(1, gift.count || 1));
    }
    await super.onDestroy(player);
    delete this.data.donationBox;
  }

  public override async onWrench(player: Player): Promise<boolean> {
    if (!(await super.onWrench(player))) {
      await this.onPlaceFail(player);
      return false;
    }

    const state = boxState(this.data);
    const meta = getItem(this.data.fg);
    const name = meta?.name ?? "Donation Box";
    const gifts = state.gifts;
    const total = gifts.length;
    const editor = (await playerHasAccessToEdit(this.world, player, this.data)) || isModOrSMod(player);
    const minRarity = state.minRarity ?? DEFAULT_MIN_RARITY;
    const hideText = (player.settingsFlags & 4) !== 0;

    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addLabelWithIcon(`\`w${name}\`\``, this.data.fg, "big")
      .embed("tilex", this.data.x)
      .embed("tiley", this.data.y);

    if (!editor) {
      if (total > 0) dialog.addTextBox(`You see \`w${total}\`\` gift(s) in the box!`);
      if (total >= MAX_GIFTS) {
        dialog.addTextBox(`This box already has \`w${total}\`\` gifts in it.  Try again later.`);
      } else {
        const own = gifts.filter((gift) => gift.senderId === player.playerId).length;
        if (own >= MAX_PER_DONOR) {
          dialog.addTextBox(`You've already crammed \`w${own}\`\` of your gifts into the box, better wait.`);
        } else {
          dialog
            .addTextBox("Want to leave a gift for the owner?")
            .addSpacer("small")
            .raw(`add_item_picker|itemid|\`wGive Gift\`\` (Min rarity: \`5${minRarity}\`\`)|Choose an item to give|\n`);
        }
      }
    } else {
      dialog.addTextBox(`You have \`w${total}\`\` gift(s) waiting:`);
      if (total > 0) {
        dialog.addSpacer("small");
        dialog.raw(displayGifts(gifts, hideText));
        dialog.addSpacer("small").addButton("clear", "`4Retrieve Gifts``");
      }
      if (total >= MAX_GIFTS) {
        dialog.addTextBox(`This box already has \`w${total}\`\` gifts in it, can't add more until you clear them.`);
      } else {
        dialog.addSpacer("small").addItemPicker("itemid", "Choose an item to give yourself", "Choose an item to give yourself");
      }
    }

    dialog.endDialog("donation_box_edit", "Cancel", "");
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

/** Resolves which item the client selected in an item picker return. */
function readPickedItem(action: { get(name: string): string }): number {
  for (const key of ["itemid", "itemID", "item_id"]) {
    const raw = action.get(key);
    if (!raw) continue;
    const id = Number.parseInt(raw.split("|")[0] ?? "", 10);
    if (Number.isInteger(id) && id > 0) return id;
  }
  return 0;
}

function showGiftDialog(player: Player, world: World, block: TileData, itemId: number): void {
  const item = getItem(itemId);
  const have = player.inventory.getAmount(itemId);
  if (!item || have <= 0) {
    const dialog = new DialogBuilder()
      .defaultColor("`o")
      .addTextBox("You don't seem to have any of those.")
      .addSpacer("small")
      .embed("tilex", block.x)
      .embed("tiley", block.y)
      .addButton("cancel", "Continue")
      .endDialog("give_item", "", "")
      .str();
    player.variants.sendOnDialogRequest(dialog);
    return;
  }

  const dialog = new DialogBuilder()
    .defaultColor("`o")
    .addLabelWithIcon(`\`w${item.name}\`\``, itemId, "big")
    .addTextBox("How many to put in the box as a gift? (Note: You will `4LOSE`` the items you give!)")
    .raw("add_text_input|count|Count:||5|\nadd_text_input|sign_text|Optional Note:||128|\nadd_spacer|small|\n")
    .embed("itemID", itemId)
    .embed("tilex", block.x)
    .embed("tiley", block.y)
    .raw("add_button|give|`4Give the item(s)``|noflags|0|0|\nadd_spacer|small|\nadd_button|cancel|`wCancel``|noflags|0|0|\nend_dialog|give_item|||\n");
  void world;
  player.variants.sendOnDialogRequest(dialog.str());
}

/** Returns gifts to the owner, dropping whatever does not fit at the box. */
function emptyDonationBox(world: World, player: Player, block: TileData): void {
  const state = boxState(block);
  const ownerId = world.getTileOwnerPlayerId(block);
  const owner = world.players.find((other) => other.playerId === ownerId);
  const recipient = owner ?? player;
  let missed = false;
  for (const gift of state.gifts) {
    const count = Math.max(1, gift.count || 1);
    const added = owner && owner.inventory.canAddItem(gift.itemId, count) ? owner.addItemInven(gift.itemId, count, false) : 0;
    if (added < count) {
      const rest = count - added;
      world.drop(recipient, block.x * 32 + 8, block.y * 32 + 8, gift.itemId, rest);
      missed = true;
    }
  }
  state.gifts = [];
  block.flags &= ~TileFlags.OPEN;
  player.sendTextBubble("`2Box emptied.``", true);
  player.sendSfx("audio/page_turn.wav");
  if (missed) player.sendTextBubble("`2(Couldn't get all of the gifts)``", true);
  new DonationBoxTile(world, block).tileUpdate();
  world.markDirty();
}

registerDialog("donation_box_edit", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.DONATION_BOX) {
    player.sendTextBubble("Huh? The box is gone!", true);
    return;
  }

  const clicked = action.get("buttonClicked");
  if (clicked === "Cancel" || clicked === "__close__") return;

  const editor = (await playerHasAccessToEdit(world, player, block)) || isModOrSMod(player);
  if (clicked === "clear") {
    if (!editor) {
      player.sendTextBubble("You can't figure out how to open it.", true);
      return;
    }
    emptyDonationBox(world, player, block);
    return;
  }

  const picked = readPickedItem(action);
  if (picked > 0) {
    if (!playerHasAccessToEdit(world, player, block) && !editor) {
      if (!player.inventory.hasItem(picked)) {
        showGiftDialog(player, world, block, picked);
        return;
      }
    }
    showGiftDialog(player, world, block, picked);
  }
});

registerDialog("give_item", async (player, action) => {
  const target = tileFromDialog(player, action);
  const world = player.world;
  if (!world) return;
  if (!target) {
    player.sendTextBubble("The box is gone!  Maybe it was put into another box?", true);
    return;
  }
  const { block } = target;
  if (getItem(block.fg)?.type !== ActionTypes.DONATION_BOX) {
    player.sendTextBubble("The box is gone!  Maybe it was put into another box?", true);
    return;
  }

  const clicked = action.get("buttonClicked");
  if (clicked === "cancel" || clicked === "Cancel" || clicked === "__close__") return;
  if (clicked !== "give") return;

  const itemId = action.getInt("itemID", 0, action.getInt("itemid", 0, 0));
  const count = action.getInt("count", 0, 0);
  const signText = action.get("sign_text");
  const clean = stripColorCodes(stripDangerousFromChat(signText, 0));

  if (count < 0) {
    player.sendTextBubble("That would only have worked if Hamumu programmed this function!", true);
    return;
  }
  if (count === 0) {
    player.sendTextBubble("You need to put a number in!", true);
    return;
  }
  if (clean.length >= 201) {
    player.sendTextBubble("Sent way too large gift letter?", true);
    logger.warn({ player: player.displayName, length: clean.length }, "suspicious donation gift letter length rejected");
    return;
  }

  if (isMutedOrTaped(player)) {
    player.sendTextBubble("You can't do that while muted!", true);
    return;
  }

  const state = boxState(block);
  const total = state.gifts.length;
  if (total >= MAX_GIFTS) {
    player.sendTextBubble("You aren't able to fit another gift inside, it's jammed full.", true);
    return;
  }

  const own = state.gifts.filter((gift) => gift.senderId === player.playerId).length;
  if (own >= MAX_PER_DONOR) {
    player.sendTextBubble("`4Woah nelly, you don't want to be TOO nice.  Try again later.``", true);
    return;
  }

  if (state.warmupAt && Date.now() < state.warmupAt) {
    player.sendTextBubble("`7[```4The donation box needs to warm up for 5 seconds before use!`7]``", true);
    return;
  }

  const item = getItem(itemId);
  const have = player.inventory.getAmount(itemId);
  if (!item || have <= 0 || count > have) {
    player.sendTextBubble("You don't have that to give!", true);
    return;
  }
  if (((item.flags ?? 0) & BlockFlags.UNTRADEABLE) !== 0 || itemId === block.fg) {
    player.sendTextBubble("You can't give that away!", true);
    return;
  }

  const minRarity = state.minRarity ?? DEFAULT_MIN_RARITY;
  const rarity = item.rarity ?? 0;
  if (rarity !== 0 && rarity < minRarity) {
    player.sendTextBubble("`7[```4This box only accepts items rarity " + minRarity + "+ or greater`7]``", true);
    return;
  }

  const removed = player.removeItemInven(itemId, count);
  if (removed <= 0) {
    player.sendTextBubble("You don't have that to give!", true);
    return;
  }

  const text = swearFilter(clean);
  state.gifts.push({
    itemId,
    count: removed,
    text,
    senderId: player.playerId,
    senderName: player.displayName || player.tankIDName,
    createdAt: Date.now(),
  });
  state.lastDonorId = player.playerId;
  state.lastDonatedAt = Date.now();

  logger.info({ player: player.displayName, world: world.name, itemId, count: removed }, "donation box gift added");
  const announcement = `\`7[\`\`\`w${player.displayName} gave gift: \`2${item.name} x${removed}\`\`\`7]\`\``;
  for (const other of world.players) other.variants.sendOnTalkBubble(player.netID, announcement, false);
  if (state.gifts.length === 1) block.flags |= TileFlags.OPEN;
  player.sendSfx("audio/page_turn.wav");
  new DonationBoxTile(world, block).tileUpdate();
  world.markDirty();
});
