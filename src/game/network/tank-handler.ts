import { TANK_PACKET_TYPE } from "../../constants";
import { logger } from "../../utils/logger";
import { placeWithMagplantRemote } from "../world/magplant";
import { getItem } from "../item/item-utils";
import { useConsumable } from "../item/consumables";
import type { GameUpdatePacket } from "../packets/game-packet";
import { Variant } from "../packets/variants";
import type { Player } from "../player";
import { ActionTypes, ITEM_ID, TileFlags } from "../world/constants";
import { isPlaceableType, tileFrom } from "../world/tiles";
import { isPasswordDoorTile, travelThroughDoor } from "../world/tiles/door-tile";
import { MYSTERY_DOOR_ITEM, useMysteryDoor } from "../world/tiles/mystery-door-tile";
import { sendPasswordDoorDialog } from "../world/tiles/password-door-tile";
import { playerHasAccessToEdit } from "../world/tiles/tile-helpers";
import type { World } from "../world/world";
import type { TileData } from "../world/types";
import { worldManager } from "../world/world-manager";
import { handleFishingCast, handleFishingMovement, handleFishingPunch } from "../fishing/fishing-manager";
import { tickGeiger } from "../geiger/geiger-manager";
import { handleSurgeryWrench } from "../surgery/surgery-manager";
import { DEAD_GEIGER_COUNTER, depositDeadGeiger } from "../world/tiles/geiger-charger-tile";
import { loadLobsterTrap } from "../world/tiles/lobster-trap-tile";
import {
  handleCookingItemActivate,
  handleCuttingBoardSlice,
  handleFoodGrinderUse,
  handleFoodGrinderWrench,
  handleOvenItemPlace,
} from "../cooking/cooking-manager";

type TankHandler = (player: Player, tank: GameUpdatePacket, world: World) => Promise<void> | void;

/** Player movement and punch/build input. */
function State(player: Player, tank: GameUpdatePacket, world: World): void {
  const data = tank.data;
  data.netID = player.netID;

  player.state.x = data.posX;
  player.state.y = data.posY;
  player.state.rotatedLeft = (data.flags & 0x10) !== 0;
  // walking in or out of a music block's radius starts or stops its stream
  world.syncMusic();

  handleFishingMovement(player, world);
  tickGeiger(player);

  world.broadcast(tank.parse()!, player.id);

  // tile the player is standing on, only reported when not punching
  if (data.tileX > 0 || data.tileY > 0) return;
  const block = world.getTileAt(Math.floor(data.posX / 32), Math.floor(data.posY / 32));
  if (!block) return;

  const item = getItem(block.fg || block.bg);
  if (item?.type === ActionTypes.CHECKPOINT) {
    const index = block.x + block.y * world.width;
    player.variants.sendVariant(Variant.from({ netID: player.netID, delay: 0 }, "SetRespawnPos", index));
    player.lastCheckpoint = { x: block.x, y: block.y };
  }
}

/**
 * Rayman's Fist punches two more tiles beyond the one hit, continuing in the
 * punch direction: sideways when the target is on the player's row, up or
 * down when it is on the player's column, diagonally otherwise.
 */
async function raymanPunch(player: Player, world: World, data: GameUpdatePacket["data"]): Promise<void> {
  const playerTileX = Math.floor(data.posX / 32);
  const playerTileY = Math.floor(data.posY / 32);
  const facing = player.state.rotatedLeft ? -1 : 1;
  const vertical = data.tileY < playerTileY ? -1 : 1;

  let dx: number;
  let dy: number;
  if (data.tileY === playerTileY) {
    dx = facing;
    dy = 0;
  } else if (data.tileX === playerTileX) {
    dx = 0;
    dy = vertical;
  } else {
    dx = facing;
    dy = vertical;
  }

  for (let step = 1; step <= 2; step++) {
    const block = world.getTileAt(data.tileX + dx * step, data.tileY + dy * step);
    if (!block || (block.fg === 0 && block.bg === 0)) continue;
    await tileFrom(world, block).onPunch(player);
  }
}

/** Raw damage dealt by digging tools, enough to break their targets in one hit. */
const DIGGING_TOOL_DAMAGE = 50;
/** Particle effect shown when a digging tool breaks its target block. */
const DIGGING_TOOL_EFFECT = 97;

/**
 * Block id that the equipped digging tool breaks in one hit, or undefined
 * when the tool does not match the tile.
 */
function diggingToolBlock(player: Player, block: TileData): number | undefined {
  const hand = player.inventory.clothes.hand;
  if (hand === ITEM_ID.DIGGERS_SPADE) {
    if (block.fg === ITEM_ID.DIRT) return block.fg;
    if (block.fg === 0 && block.bg === ITEM_ID.CAVE_BACKGROUND) return block.bg;
  } else if (hand === ITEM_ID.POSEIDONS_DIGGER_TRIDENT) {
    if (block.fg === ITEM_ID.DEEP_SAND) return block.fg;
    if (block.fg === 0 && block.bg === ITEM_ID.OCEAN_ROCK) return block.bg;
  }
  return undefined;
}

/** Punch, wrench or place on a tile. */
async function TileChangeRequest(player: Player, tank: GameUpdatePacket, world: World): Promise<void> {
  const data = tank.data;
  const block = world.getTileAt(data.tileX, data.tileY);
  if (!block) return;
  if (data.itemID === ITEM_ID.MAGPLANT_REMOTE) {
    if (player.inventory.hasItem(ITEM_ID.MAGPLANT_REMOTE)) await placeWithMagplantRemote(player, world, block);
    return;
  }

  if (data.itemID === ITEM_ID.FIST) {
    if (handleFishingPunch(player, world)) return;
    if (await handleCuttingBoardSlice(player, world, block)) return;
    const diggingBlock = diggingToolBlock(player, block);
    const punched =
      diggingBlock === undefined
        ? await tileFrom(world, block).onPunch(player)
        : await tileFrom(world, block).onPunch(player, DIGGING_TOOL_DAMAGE);
    if (punched && diggingBlock !== undefined) {
      world.sendParticleEffect(DIGGING_TOOL_EFFECT, block.x * 32 + 16, block.y * 32 + 16, diggingBlock);
    }
    if (player.inventory.clothes.hand === ITEM_ID.RAYMANS_FIST) await raymanPunch(player, world, data);
  } else if (data.itemID === ITEM_ID.WRENCH) {
    if (handleSurgeryWrench(player, world, data.tileX, data.tileY, block.fg)) return;
    if (handleFoodGrinderWrench(player, block)) return;
    await tileFrom(world, block).onWrench(player);
  } else {
    const itemMeta = getItem(data.itemID);
    if (!itemMeta) return;
    const type = itemMeta.type ?? ActionTypes.FOREGROUND;

    // bait on a lobster trap loads it instead of casting
    if (await loadLobsterTrap(player, world, block, itemMeta.id ?? 0)) return;
    // items used on a Food Grinder or Cooking Oven go into the appliance before consumable/fishing checks
    if (handleFoodGrinderUse(player, block, itemMeta.id ?? 0)) return;
    if (await handleOvenItemPlace(player, world, block, itemMeta.id ?? 0)) return;

    if (await handleFishingCast(player, world, data.itemID, data.tileX, data.tileY)) return;

    if (await tileFrom(world, block).onItemUse(player, itemMeta)) return;

    if (type === ActionTypes.CONSUMABLE) {
      await useConsumable(player, world, itemMeta, data.tileX, data.tileY);
      return;
    }

    // the Dead Geiger Counter is a wearable item, but using it on a Geiger
    // Charger drops it in to charge
    if (itemMeta.id === DEAD_GEIGER_COUNTER && (await depositDeadGeiger(player, world, block))) return;

    // clothes are never placed. Used on the player's own tile they toggle
    // wear/unwear, anywhere else the click is ignored
    if (type === ActionTypes.CLOTHES || type === ActionTypes.ANCES) {
      if (itemMeta.id === 3172 && player.playMods.has("malpractice")) {
        player.equipClothes(3172);
        return;
      }
      const ownX = Math.floor((player.state.x + 10) / 32);
      const ownY = Math.floor((player.state.y + 16) / 32);
      if (data.tileX === ownX && data.tileY === ownY) player.equipClothes(itemMeta.id ?? 0);
      return;
    }

    if (!isPlaceableType(type)) {
      player.sendTextBubble("That item isn't supported on this server yet.");
      return;
    }

    if (type === ActionTypes.BACKGROUND) {
      // keep the current foreground behaviour
      await tileFrom(world, block).onPlaceBackground(player, itemMeta);
    } else if (block.fg === 0) {
      await tileFrom(world, block, type, itemMeta.id).onPlaceForeground(player, itemMeta);
    } else {
      await tileFrom(world, block).onItemPlace(player, itemMeta);
    }
  }

  world.markDirty();
}

/** Door usage. */
async function TileActivateRequest(player: Player, tank: GameUpdatePacket, world: World): Promise<void> {
  const block = world.getTileAt(tank.data.tileX, tank.data.tileY);
  // the main door always leads out, even when its door data went missing
  if (block?.fg === ITEM_ID.MAIN_DOOR) return player.leaveWorld();
  if (!block?.door) return;

  // the door extra's lock bit (serialized as 0x8) restricts use to editors
  if (!(block.flags & TileFlags.PUBLIC) && !(await playerHasAccessToEdit(world, player, block))) {
    player.sendTextBubble("The door is locked.", false);
    return;
  }

  const centerX = block.x * 32 + 16;
  const centerY = block.y * 32 + 16;
  if (Math.hypot(player.state.x - centerX, player.state.y - centerY) > 128) {
    player.sendTextBubble("You can't reach that!", false);
    return;
  }

  if (isPasswordDoorTile(block)) {
    if (!(block.door.password ?? "")) {
      player.sendTextBubble("No password has been set yet!", false);
      return;
    }
    sendPasswordDoorDialog(player, block);
    return;
  }
  if (block.fg === MYSTERY_DOOR_ITEM) {
    await useMysteryDoor(player, world, block);
    return;
  }

  await travelThroughDoor(player, world, block.door.destination ?? "");
}

/** Picking up a dropped item. */
function ItemActivateObjectRequest(player: Player, tank: GameUpdatePacket, world: World): void {
  if (player.state.isGhost) return;
  world.collect(player, tank.data.itemID);
}

/** Using an item from the backpack: wear clothes, convert locks. */
async function ItemActivateRequest(player: Player, tank: GameUpdatePacket): Promise<void> {
  const itemId = tank.data.itemID;
  const item = getItem(itemId);
  if (!item || !player.inventory.hasItem(itemId)) return;

  if (await handleCookingItemActivate(player, itemId)) return;

  if (item.type === ActionTypes.LOCK) {
    const convert = (from: number, fromAmount: number, to: number, toAmount: number, message: string, tooMany: string) => {
      if (player.inventory.getAmount(from) < fromAmount) return;
      if (player.inventory.getAmount(to) + toAmount > 200) {
        player.sendTextBubble(tooMany);
        return;
      }
      player.removeItemInven(from, fromAmount);
      player.addItemInven(to, toAmount);
      player.sendTextBubble(message);
    };

    switch (itemId) {
      case ITEM_ID.BLUE_GEM_LOCK:
        convert(ITEM_ID.BLUE_GEM_LOCK, 1, ITEM_ID.DIAMOND_LOCK, 100, "You shattered a Blue Gem Lock into 100 Diamond Locks!", "Whoops, you're holding too many Diamond Locks!");
        break;
      case ITEM_ID.DIAMOND_LOCK:
        convert(ITEM_ID.DIAMOND_LOCK, 1, ITEM_ID.WORLD_LOCK, 100, "You shattered a Diamond Lock into 100 World Locks!", "Whoops, you're holding too many World Locks!");
        break;
      case ITEM_ID.WORLD_LOCK:
        convert(ITEM_ID.WORLD_LOCK, 100, ITEM_ID.DIAMOND_LOCK, 1, "You compressed 100 World Locks into a Diamond Lock!", "Whoops, you're holding too many Diamond Locks!");
        break;
    }
    await player.saveToDatabase();
    return;
  }

  if (item.type === ActionTypes.CLOTHES || item.type === ActionTypes.ANCES) {
    player.equipClothes(itemId);
    return;
  }

  // a consumable used from the backpack is used on the player's own tile
  if (item.type === ActionTypes.CONSUMABLE && player.world) {
    await useConsumable(player, player.world, item, Math.floor((player.state.x + 10) / 32), Math.floor((player.state.y + 15) / 32));
  }
}

/** Selected item in the hotbar changed; relay to the world. */
function SetIconState(player: Player, tank: GameUpdatePacket, world: World): void {
  tank.data.netID = player.netID;
  tank.data.flags = player.state.rotatedLeft ? 16 : 0;
  world.broadcast(tank.parse()!, player.id);
}

const TankMap: Partial<Record<number, TankHandler>> = {
  [TANK_PACKET_TYPE.STATE]: State,
  [TANK_PACKET_TYPE.TILE_CHANGE_REQUEST]: TileChangeRequest,
  [TANK_PACKET_TYPE.TILE_ACTIVATE_REQUEST]: TileActivateRequest,
  [TANK_PACKET_TYPE.ITEM_ACTIVATE_OBJECT_REQUEST]: ItemActivateObjectRequest,
  [TANK_PACKET_TYPE.ITEM_ACTIVATE_REQUEST]: ItemActivateRequest,
  [TANK_PACKET_TYPE.SET_ICON_STATE]: SetIconState,
};

/**
 * Dispatches an incoming GAME_PACKET to its handler. Everything except
 * DISCONNECT requires the player to be inside a world.
 */
export async function handleTankPacket(player: Player, tank: GameUpdatePacket): Promise<void> {
  if (tank.data.type === TANK_PACKET_TYPE.DISCONNECT) {
    player.disconnectNow();
    return;
  }

  const world = player.world;
  if (!world) return;

  const handler = TankMap[tank.data.type];
  if (!handler) return;

  try {
    await handler(player, tank, world);
  } catch (err) {
    logger.error({ err, type: TANK_PACKET_TYPE[tank.data.type], player: player.tankIDName }, "failed to handle game packet");
  }
}
