import "../src/game/index";
import { describe, expect, spyOn, test } from "bun:test";
import type { ItemDefinition } from "grow-items";
import * as itemUtils from "../src/game/item/item-utils";
import { dialogs } from "../src/game/network/dialog-handler";
import type { Player } from "../src/game/player";
import { TextParser } from "../src/utils/text-parser";
import { ActionTypes, TileFlags } from "../src/game/world/constants";
import type { TileData, WorldData } from "../src/game/world/types";
import { World } from "../src/game/world/world";
import { ChemicalCombinerTile } from "../src/game/world/tiles/chemical-combiner-tile";

const OVEN_ID = 952;

/** Item metadata used by the oven fixture: a closed LAB block (collision 4). */
function ovenItem(id: number): ItemDefinition {
  return {
    id,
    name: "E-Z Cook Oven",
    type: ActionTypes.LAB,
    collisionType: 4,
    breakHits: 10,
    flags: 0,
  } as ItemDefinition;
}

function makeWorld(blocks: TileData[]): World {
  const data: WorldData = {
    name: "TEST",
    width: blocks.length,
    height: 1,
    blocks,
    dropped: { uid: 0, items: [] },
    weather: { id: 0 },
  };
  const world = new World(data);
  world.markDirty = () => {};
  return world;
}

function makePlayer(world: World): Player {
  return {
    world,
    currentWorld: "TEST",
    playerId: 0,
    netID: 1,
    isDeveloper: false,
    tankIDName: "tester",
    state: { x: 0, y: 0, rotatedLeft: false },
    inventory: { getAmount: () => 1, hasItem: () => true, canAddItem: () => true },
    sendTextBubble: () => {},
    sendInventory: () => {},
    sendPlayPositioned: () => {},
    sendClothesToWorld: () => {},
    removeItemInven: () => 1,
  } as unknown as Player;
}

describe("E-Z Cook Oven", () => {
  test("punching opens the oven and lets items be dropped on it", async () => {
    const spy = spyOn(itemUtils, "getItem").mockImplementation((id) => ovenItem(id));
    try {
      const playerTile = { fg: 0, bg: 0, x: 0, y: 0, flags: 0 } as TileData;
      const ovenTile = { fg: OVEN_ID, bg: 0, x: 1, y: 0, flags: 0 } as TileData;
      const world = makeWorld([playerTile, ovenTile]);
      world.hasTilePermission = async () => true;
      world.giveOrTake = () => 0;
      const dropped: Array<{ x: number; y: number; id: number }> = [];
      world.drop = (_player, x, y, id) => {
        dropped.push({ x, y, id });
      };

      const player = makePlayer(world);
      const oven = new ChemicalCombinerTile(world, ovenTile);

      expect(world.isSolid(1, 0)).toBe(true);
      await oven.onPunch(player);
      expect(ovenTile.flags & TileFlags.OPEN).toBe(TileFlags.OPEN);
      expect(world.isSolid(1, 0)).toBe(false);

      const bubbles: string[] = [];
      player.sendTextBubble = (text: string) => {
        bubbles.push(text);
      };
      await dialogs.get("drop_end")!(player, new TextParser("itemID|2\ndrop_count|1"));

      expect(bubbles).not.toContain("You can't drop that here, face somewhere with open space.");
      expect(dropped).toHaveLength(1);
      expect(Math.floor(dropped[0]!.x / 32)).toBe(1);
      expect(Math.floor(dropped[0]!.y / 32)).toBe(0);
    } finally {
      spy.mockRestore();
    }
  });

  test("a closed oven still rejects drops on its tile", async () => {
    const spy = spyOn(itemUtils, "getItem").mockImplementation((id) => ovenItem(id));
    try {
      const playerTile = { fg: 0, bg: 0, x: 0, y: 0, flags: 0 } as TileData;
      const ovenTile = { fg: OVEN_ID, bg: 0, x: 1, y: 0, flags: 0 } as TileData;
      const world = makeWorld([playerTile, ovenTile]);
      world.giveOrTake = () => 0;
      let dropped = 0;
      world.drop = () => {
        dropped++;
      };

      const player = makePlayer(world);
      const bubbles: string[] = [];
      player.sendTextBubble = (text: string) => {
        bubbles.push(text);
      };
      await dialogs.get("drop_end")!(player, new TextParser("itemID|2\ndrop_count|1"));

      expect(bubbles).toContain("You can't drop that here, face somewhere with open space.");
      expect(dropped).toBe(0);
    } finally {
      spy.mockRestore();
    }
  });

  test("drops are clamped inside the target tile", async () => {
    const spy = spyOn(itemUtils, "getItem").mockImplementation((id) => ovenItem(id));
    try {
      const blocks = [0, 1, 2, 3].map((x) => ({ fg: 0, bg: 0, x, y: 0, flags: 0 }) as TileData);
      const world = makeWorld(blocks);
      // player on tile 2 facing right: x = 64 + 10 + 24 - 4 = 94 (last pixel),
      // y = 0 + 16 + 7 = 23
      world.giveOrTake = (_offset, range) => (range === 4 ? -4 : 7);
      const dropped: Array<{ x: number; y: number }> = [];
      world.drop = (_player, x, y) => {
        dropped.push({ x, y });
      };

      const player = makePlayer(world);
      player.state.x = 64;
      await dialogs.get("drop_end")!(player, new TextParser("itemID|2\ndrop_count|1"));

      expect(dropped).toHaveLength(1);
      // raw x 94 already sits on tile 2, the clamp keeps it 3 px from the edge
      expect(dropped[0]!.x).toBe(93);
      expect(dropped[0]!.y).toBe(23);
    } finally {
      spy.mockRestore();
    }
  });
});
