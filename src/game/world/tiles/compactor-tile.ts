import type { ItemDefinition } from "grow-items";
import { registerDialog, tileFromDialog } from "../../network/dialog-handler";
import { getBaseItem, getItem, recycleGemAmount } from "../../item/item-utils";
import type { Player } from "../../player";
import { logger } from "../../../utils/logger";
import { Tile } from "../tile";
import { ActionTypes, ITEM_ID } from "../constants";
import type { TileData } from "../types";
import { getDistToTileInTiles, giveItemOrDropOnTile } from "./tile-helpers";

const CLOTHING_TYPE = ActionTypes.CLOTHES;
const GARBAGE_ID = 0x358;
const GEMS_ID = 0x70;
const MYSTERY_DRESS_ID = 0xa54;

const INFO_DIALOG =
  "set_default_color|`o\nadd_label_with_icon|big|`wClothing Compactor``|left|" +
  ITEM_ID.CLOTHING_COMPACTOR +
  "|\nadd_textbox|Tap (almost) any clothing on this device to crush it down, permanently destroying it. If you just have extra clothes taking up space, crush 'em!|left|\n" +
  "add_textbox|The results may surprise you! But probably you will get seeds or gems.|left|\n" +
  "end_dialog|compactor|Thanks for the info!||\n";

const BUBBLE_CLOSER = "`5[`2I'll need to get closer``]``";
const BUBBLE_CLOTHING_ONLY = "`5[`2I can only crush clothing in here!``]``";
const BUBBLE_SPLICEABLE_ONLY = "`5[`2Only spliceable clothing can be crushed!``]``";
const BUBBLE_FANCY = "`5[`2Those clothes are too fancy to destroy!``]``";
const BUBBLE_COSMIC = "`5[`2Those clothes are too cosmic to destroy!``]``";
const BUBBLE_GONE = "`5[`2You don't have that item anymore``]``";
const BUBBLE_NOT_ENOUGH = "`5[`2You don't have that many!``]``";

interface WeightedChoice {
  itemId: number;
  weight: number;
}

function chooseWeighted(choices: readonly WeightedChoice[]): number {
  const total = choices.reduce((sum, choice) => sum + choice.weight, 0);
  let roll = Math.floor(Math.random() * total);
  for (const choice of choices) {
    if (roll < choice.weight) return choice.itemId;
    roll -= choice.weight;
  }
  return choices[choices.length - 1]?.itemId ?? GARBAGE_ID;
}

function recipeOf(itemId: number): [number, number] {
  const recipe = getItem(itemId)?.recipe ?? [];
  return [recipe[0] ?? 0, recipe[1] ?? 0];
}

function isSpliceable(recipe: [number, number]): boolean {
  return recipe[0] !== 0 && recipe[1] !== 0;
}

function isTooFancy(item: ItemDefinition): boolean {
  return ((item.flags ?? 0) & 0x8400) !== 0 || (item.rarity ?? 0) >= 0xc9;
}

function isCosmic(recipe: [number, number]): boolean {
  return recipe.some((value) => value === 0x7f3 || value === 0x7f5);
}

function isVowel(char: string): boolean {
  return /^[aeiou]/i.test(char);
}

function readInt(action: Parameters<Parameters<typeof registerDialog>[1]>[1], key: string): number | undefined {
  if (!action.contains(key)) return undefined;
  const raw = action.get(key);
  if (!/^-?\d+$/.test(raw)) return undefined;
  return Number.parseInt(raw, 10);
}

function sendInfoDialog(player: Player): void {
  player.variants.sendOnDialogRequest(INFO_DIALOG);
}

function sendCrushDialog(player: Player, tile: TileData, itemId: number, baseName: string, owned: number): void {
  const dialog =
    "set_default_color|`o\nadd_label_with_icon|big|`wCrush " +
    baseName +
    "``|left|" +
    itemId +
    "|\nembed_data|tilex|" +
    tile.x +
    "\nembed_data|tiley|" +
    tile.y +
    "\nadd_textbox|You have " +
    owned +
    " " +
    baseName +
    ". How many will you crush?|left|\n" +
    "add_textbox|`4Beware:`` If you don't have room in your inventory for the resulting items, they will drop on the floor.|left|\n" +
    "add_text_input|count||" +
    owned +
    "|5|\n" +
    "embed_data|itemID|" +
    itemId +
    "\n" +
    "end_dialog|compactor|Cancel|OK|\n";
  player.variants.sendOnDialogRequest(dialog);
}

function grantEpicQuestCredit(player: Player, credit: number): void {
  player.quests.grantEpicQuestCredit(credit);
}

function buildFeedback(count: number, originalName: string, player: Player, results: readonly [number, number][]): string {
  const entries: string[] = [];

  for (const [itemId, amount] of results) {
    if (itemId === GEMS_ID) {
      entries.push(amount === 1 ? "a Gem" : `${amount} Gems`);
      continue;
    }

    const prefix = itemId === GARBAGE_ID ? "`1" : "`2";
    const baseName = getItem(itemId)?.name ?? "item";
    const amountText =
      amount === 1 ? (isVowel(baseName[0] ?? "") ? "an " : "a ") : `${amount} `;
    entries.push(prefix + amountText + baseName + "``");
  }

  let ending = "";
  for (let i = 0; i < entries.length; i++) {
    if (i > 0) {
      ending += ", ";
      if (i === entries.length - 1) ending += "and ";
    }
    ending += entries[i];
  }
  return `From crushing ${count} ${originalName}, ${player.displayName} extracted ${ending}.`;
}

function broadcastFeedback(world: Player["world"], player: Player, feedback: string): void {
  if (!world) return;
  const wrapped = "`7[``" + feedback + "`7]``";
  for (const other of world.players) {
    other.variants.sendOnTalkBubble(player.netID, wrapped, false);
    other.variants.sendOnConsoleMessage(wrapped);
  }
}

/** Clothing Compactor. Plain tile with no extra payload; only crush interactions. */
export class CompactorTile extends Tile {
  public override async onItemUse(player: Player, itemMeta: ItemDefinition): Promise<boolean> {
    if (this.data.fg !== ITEM_ID.CLOTHING_COMPACTOR) return false;

    const itemId = itemMeta.id ?? 0;
    const item = getItem(itemId);
    if (!item) return true;

    if ((item.type ?? 0) < 2) {
      sendInfoDialog(player);
      return true;
    }

    if (getDistToTileInTiles(player, this.data) > 3) {
      player.sendTextBubble(BUBBLE_CLOSER, false);
      return true;
    }

    if (item.type !== CLOTHING_TYPE) {
      player.sendTextBubble(BUBBLE_CLOTHING_ONLY, false);
      return true;
    }

    const seedRecipe = recipeOf(itemId + 1);
    if (!isSpliceable(seedRecipe) && ((item.flags ?? 0) & 0x800) === 0) {
      player.sendTextBubble(BUBBLE_SPLICEABLE_ONLY, false);
      return true;
    }

    if (isTooFancy(item)) {
      player.sendTextBubble(BUBBLE_FANCY, false);
      return true;
    }

    const owned = player.inventory.getAmount(itemId);
    if (owned <= 0) {
      player.sendTextBubble(BUBBLE_GONE, false);
      return true;
    }

    sendCrushDialog(player, this.data, itemId, item.name ?? "item", owned);
    return true;
  }
}

registerDialog("compactor", async (player, action) => {
  const target = tileFromDialog(player, action);
  if (!target) return;
  const { world, block } = target;

  const itemId = readInt(action, "itemID");
  const count = readInt(action, "count");
  if (itemId === undefined || count === undefined) return;

  if (block.fg !== ITEM_ID.CLOTHING_COMPACTOR) {
    player.sendTextBubble("The Compactor has vanished!", false);
    return;
  }
  if (count === 0) return;
  if (count < 0) {
    player.sendTextBubble("Nice try, kiddo.", false);
    return;
  }

  const originalItem = getItem(itemId);
  const baseId = getBaseItem(itemId);
  const baseItem = getItem(baseId);
  if (!originalItem || !baseItem) return;

  const recipe = recipeOf(baseId + 1);
  if (baseItem.type !== CLOTHING_TYPE) {
    player.sendTextBubble(BUBBLE_CLOTHING_ONLY, false);
    return;
  }
  if (!isSpliceable(recipe)) {
    player.sendTextBubble(BUBBLE_SPLICEABLE_ONLY, false);
    return;
  }
  if (isTooFancy(baseItem)) {
    player.sendTextBubble(BUBBLE_FANCY, false);
    return;
  }
  if (isCosmic(recipe)) {
    player.sendTextBubble(BUBBLE_COSMIC, false);
    return;
  }

  if (player.inventory.getAmount(itemId) < count) {
    player.sendTextBubble(BUBBLE_NOT_ENOUGH, false);
    return;
  }

  player.removeItemInven(itemId, count);
  player.addXp(count);

  const choices: WeightedChoice[] = [
    { itemId: GARBAGE_ID, weight: 1000 },
    { itemId: GEMS_ID, weight: 1000 },
    { itemId: 0x99e, weight: 100 },
  ];
  if ((baseItem.rarity ?? 0) > 0x32) {
    choices.push(
      { itemId: 0x996, weight: 10 },
      { itemId: 0x998, weight: 10 },
      { itemId: 0x99c, weight: 10 },
      { itemId: 0x99a, weight: 10 },
      { itemId: 0xb78, weight: 10 },
      { itemId: 0xc6a, weight: 2 },
      { itemId: 0x1392, weight: 10 },
    );
  }
  if (itemId >= 0xa58 && itemId - 0xa58 < 0x17) {
    choices.push({ itemId: MYSTERY_DRESS_ID, weight: 100 });
  }
  choices.push({ itemId: baseId + 1, weight: 100 });
  choices.push({ itemId: recipe[0], weight: 2000 });
  choices.push({ itemId: recipe[1], weight: 2000 });

  for (const splice of recipe) {
    let adjusted = splice - 1;
    if (adjusted === 0x262) adjusted = 0x263;
    else if (adjusted === 0x1166) adjusted = 0x1167;
    choices.push({ itemId: adjusted, weight: 500 });
  }

  const results: [number, number][] = [];
  for (let i = 0; i < count; i++) {
    const rolledId = chooseWeighted(choices);
    let amount = 1;
    if (rolledId === GEMS_ID) {
      const gems = recycleGemAmount(itemId, 1);
      if (gems !== 0) amount = gems;
    }
    const existing = results.find(([id]) => id === rolledId);
    if (existing) existing[1] += amount;
    else results.push([rolledId, amount]);
  }

  for (const [resultId, amount] of results) {
    if (resultId === GEMS_ID) {
      player.addGems(amount);
    } else {
      giveItemOrDropOnTile(world, player, resultId, amount, block);
      if (resultId === MYSTERY_DRESS_ID) grantEpicQuestCredit(player, 0x15);
    }
  }

  const feedback = buildFeedback(count, originalItem.name ?? "item", player, results);
  broadcastFeedback(world, player, feedback);
  logger.info({ playerId: player.playerId, player: player.displayName, itemId, count, feedback }, "compactor crushed clothing");
});
