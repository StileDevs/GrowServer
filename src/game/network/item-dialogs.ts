import { getItem } from "../item/item-utils";
import { CADUCEUS_ID } from "../quests/constants";
import type { Player } from "../player";
import { ActionTypes, ITEM_ID } from "../world/constants";
import { registerDialog } from "./dialog-handler";

/**
 * Dialog returns for backpack actions (drop, trash) and the gazette.
 */

function parseCount(player: Player, raw: string): number | null {
  if (!/^\d+$/.test(raw)) {
    player.sendTextBubble("Uh oh, thats not a valid number");
    return null;
  }
  return Number.parseInt(raw, 10);
}

registerDialog("gazzette_end", () => {});

registerDialog("drop_end", (player, action) => {
  const itemId = action.getInt("itemID", 0, 0);
  if (itemId === CADUCEUS_ID) return player.sendTextBubble("Caduceus cannot be dropped.");
  const count = parseCount(player, action.get("drop_count"));
  if (count === null) return;

  const owned = player.inventory.getAmount(itemId);
  if (owned <= 0) return player.sendTextBubble("That item, does not exist in your inventory");
  if (count > owned) return player.sendTextBubble("Really?");
  if (count <= 0) return player.sendTextBubble("Nice try. You remind me of myself at that age.");
  if (itemId === ITEM_ID.FIST || itemId === ITEM_ID.WRENCH) return player.sendTextBubble("You'd be sorry if you lost that.");

  const isFish = getItem(itemId)?.type === ActionTypes.PETFISH;
  if (isFish && count !== owned) {
    player.sendInventory();
    return player.sendTextBubble("Please don't chop up the fish.");
  }

  const world = player.world;
  if (!world) return;

  // official GameClient::OnDropItem: the drop lands in front of the avatar,
  // 0.75 tiles (±24 px) away from its center, with a small random offset
  const centerX = player.state.x + 10;
  const centerY = player.state.y + 16;
  let x = centerX + (player.state.rotatedLeft ? -24 : 24) + world.giveOrTake(0, 4);
  let y = centerY + world.giveOrTake(0, 8);

  const targetTileX = Math.floor(x / 32);
  const targetTileY = Math.floor(y / 32);

  if (world.isSolid(targetTileX, targetTileY)) {
    player.sendInventory();
    player.sendTextBubble("You can't drop that here, face somewhere with open space.");
    player.sendPlayPositioned("audio/cant_place_tile.wav");
    return;
  }

  if (world.countDropsInTile(targetTileX, targetTileY) > 19) {
    player.sendInventory();
    player.sendTextBubble("You can't drop that here, find an emptier spot!");
    player.sendPlayPositioned("audio/cant_place_tile.wav");
    return;
  }

  if (world.getTileAt(targetTileX, targetTileY)?.fg === 6) {
    player.sendInventory();
    player.sendTextBubble("You can't drop items on the white door.");
    player.sendPlayPositioned("audio/cant_place_tile.wav");
    return;
  }

  // keep the dropped object inside the target tile (official clamp)
  const tileLeft = targetTileX * 32;
  const tileTop = targetTileY * 32;
  x = Math.min(Math.max(x, tileLeft + 2), tileLeft + 29);
  y = Math.min(Math.max(y, tileTop + 2), tileTop + 29);

  player.removeItemInven(itemId, count);
  world.drop(player, x, y, itemId, count, { noSimilar: isFish });
  if (isFish) player.sendInventory();
  player.sendClothesToWorld();
});

registerDialog("trash_end", (player, action) => {
  const itemId = action.getInt("itemID", 0, 0);
  const count = parseCount(player, action.get("trash_count"));
  if (count === null) return;

  const owned = player.inventory.getAmount(itemId);
  if (owned <= 0) return player.sendTextBubble("That item, seems not exist in your inventory");
  if (count > owned) return player.sendTextBubble("Really?");
  if (itemId === ITEM_ID.FIST || itemId === ITEM_ID.WRENCH) return player.sendTextBubble("Cannot trash this item.");
  if (count <= 0) return player.sendTextBubble("Nice try. You remind me of myself at that age.");

  const isFish = getItem(itemId)?.type === ActionTypes.PETFISH;
  if (isFish && count !== owned) {
    player.sendInventory();
    return player.sendTextBubble("Please don't chop up the fish.");
  }

  player.removeItemInven(itemId, count);
  if (isFish) player.sendInventory();
  player.sendSfx("audio/trash.wav");
  player.sendClothesToWorld();
  player.variants.sendOnConsoleMessage(
    isFish ? `You trashed \`w${count} lb. ${getItem(itemId)?.name}` : `You trashed \`w${count} ${getItem(itemId)?.name}`,
  );
});
