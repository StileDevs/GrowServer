import { GameUpdatePacket } from "./game-packet";
import { ExtendBuffer } from "../../utils/extend-buffer";
import { CLIENT_FEATURE_FLAG, LOGIN_FEATURE_FLAGS, LOGON_MODE, TANK_PACKET_FLAGS, TANK_PACKET_TYPE } from "../../constants";
import type { PlayerClothes, PlayerInventory } from "../player/inventory";
import type { CharacterStats } from "../player/play-mods";
import { worldManager } from "../world/world-manager";
import { buildWorldSelectMarkup } from "../world/world-select";
import { Packet, PacketKind, Peer } from "growtopia.wasm";
import { TextParser } from "../../utils/text-parser";
import { Color } from "../../utils/color";
import {
  itemsCompressed,
  itemsHash,
  itemsModifiedCompressed,
  itemsModifiedHash,
  itemsModifiedRaw,
  itemsRaw,
  playerTributeHash,
  playerTributeRaw,
} from "../item/item-info";
import { serverManager } from "../server/server-manager";
import { getServerAddress, serverConfig } from "../../configs/server-config";
import { DialogBuilder } from "../../utils/dialog-builder";
import { buildEmoticonData, EMOTICON_DATA_VERSION } from "./emoticons";

/**
 * Types for each Argument.
 */
export enum VariantTypes {
  NONE,
  FLOAT_1,
  STRING,
  FLOAT_2,
  FLOAT_3,
  UNSIGNED_INT,
  SIGNED_INT = 0x9,
  SIGNED_INT64 = 0xa,
}

/**
 * Growtopia Packet Types
 */
export enum PacketTypes {
  UNK,
  HELLO,
  STR,
  ACTION,
  TANK,
  ERROR,
  TRACK,
  CLIENT_LOG_REQ,
  CLIENT_LOG_RES,
}

/**
 * The argument type for the variant.
 */
/** A number that must be encoded as a signed 32-bit variant (type 9) even when it is not negative. */
export interface VariantSignedInt {
  int: number;
}

/** A number encoded as a signed 64-bit variant (type 10). */
export interface VariantInt64 {
  int64: number;
}

export type VariantArg = string | number[] | number | VariantSignedInt | VariantInt64;

/**
 * Marks a number as a signed 64-bit variant argument (used for gem counts on 5.61+).
 */
export function int64(value: number): VariantInt64 {
  return { int64: value };
}

/**
 * Marks a number as a signed 32-bit variant argument. Plain non-negative
 * numbers are encoded unsigned; the client reads some parameters (GDPR
 * override, GrowID flag) as signed ints, matching the official server.
 */
export function int32(value: number): VariantSignedInt {
  return { int: value };
}

/**
 * Options for the Variant Packet
 */
export interface VariantOptions {
  /**
   * The netID of the variant.
   */
  netID?: number;

  /**
   * They delay (in ms) on when the client will execute the packet.
   */
  delay?: number;
}
export interface VariantTypeBase {
  index: number;
  type: number;
  typeName: string;
}

export interface VariantTypeNumber extends VariantTypeBase {
  value: number;
}

export interface VariantTypeFloat extends VariantTypeBase {
  value: number[];
}

export interface VariantTypeString extends VariantTypeBase {
  value: string;
}

export type VariantArray = VariantTypeString | VariantTypeNumber | VariantTypeFloat;

/**
 * Represents the Variant class.
 */
export class Variant {
  public index: number = 0;

  /**
   * Creates a new instance of the Variant class.
   * @param options The options for the variant.
   * @param args The arguments of the Variant.
   */
  constructor(
    public options: VariantOptions = {},
    public args: VariantArg[] = [],
  ) {}

  /**
   * Creates a new Variant class.
   * @param opts The options for the variant.
   * @param args The arguments of the Variant.
   */
  public static from(opts?: VariantOptions | VariantArg, ...args: VariantArg[]): Variant {
    if (typeof opts === "string" || typeof opts === "number" || Array.isArray(opts)) {
      args.unshift(opts);
      opts = { netID: -1, delay: 0 };
    }

    return new Variant(opts as VariantOptions, args);
  }

  /**
   * Converts buffer data to an array of Variant elements using ExtendBuffer.
   * @param data The buffer or ExtendBuffer data.
   */
  public static toArray(data: Buffer | number[] | ExtendBuffer): VariantArray[] {
    const extendBuf = data instanceof ExtendBuffer ? data : new ExtendBuffer(Array.from(data));
    const arr: VariantArray[] = [];

    extendBuf.mempos = 60;
    const count = extendBuf.readU8();

    for (let i = 1; i <= count; i++) {
      const index = extendBuf.readU8();
      const type = extendBuf.readU8();
      const typeName = VariantTypes[type] ?? "NONE";

      switch (type) {
        case VariantTypes.STRING: {
          const value = extendBuf.readString(4);
          arr.push({ index, type, typeName, value });
          break;
        }
        case VariantTypes.UNSIGNED_INT: {
          const value = extendBuf.readU32();
          arr.push({ index, type, typeName, value });
          break;
        }
        case VariantTypes.SIGNED_INT: {
          const value = extendBuf.readI32();
          arr.push({ index, type, typeName, value });
          break;
        }
        case VariantTypes.FLOAT_1: {
          const value = [extendBuf.readFloat()];
          arr.push({ index, type, typeName, value });
          break;
        }
        case VariantTypes.FLOAT_2: {
          const value = [extendBuf.readFloat(), extendBuf.readFloat()];
          arr.push({ index, type, typeName, value });
          break;
        }
        case VariantTypes.FLOAT_3: {
          const value = [extendBuf.readFloat(), extendBuf.readFloat(), extendBuf.readFloat()];
          arr.push({ index, type, typeName, value });
          break;
        }
      }
    }

    return arr;
  }

  /** Wraps the parsed variant into a reliable ENet packet. */
  public parsePacket(): Packet {
    return new Packet(this.parse(), PacketKind.Reliable);
  }

  /**
   * Parses the data of the Variant and returns a GameUpdatePacket from it.
   */
  public parse(): Buffer {
    const extendBuf = new ExtendBuffer(0);

    extendBuf.writeU8(this.args.length);

    this.args.forEach((arg) => {
      extendBuf.writeU8(this.index++);

      switch (typeof arg) {
        case "string": {
          extendBuf.writeU8(VariantTypes.STRING);
          extendBuf.writeString(arg, 4);
          break;
        }

        case "number": {
          if (arg < 0) {
            extendBuf.writeU8(VariantTypes.SIGNED_INT);
            extendBuf.writeI32(arg);
          } else {
            extendBuf.writeU8(VariantTypes.UNSIGNED_INT);
            extendBuf.writeU32(arg);
          }
          break;
        }

        case "object": {
          if (!Array.isArray(arg)) {
            if ("int64" in arg) {
              extendBuf.writeU8(VariantTypes.SIGNED_INT64);
              const bytes = Buffer.alloc(8);
              bytes.writeBigInt64LE(BigInt(Math.trunc(arg.int64)));
              extendBuf.writeBytes(bytes);
              return;
            }
            extendBuf.writeU8(VariantTypes.SIGNED_INT);
            extendBuf.writeI32(arg.int);
            return;
          }

          const type = VariantTypes[`FLOAT_${arg.length}` as "FLOAT_1" | "FLOAT_2" | "FLOAT_3"];
          if (!type) return;

          extendBuf.writeU8(type);
          arg.forEach((floatVal) => {
            extendBuf.writeFloat(floatVal);
          });
          break;
        }
      }
    });

    const tank = GameUpdatePacket.from({
      type: TANK_PACKET_TYPE.CALL_FUNCTION,
      objectType: 0,
      jumpCount: 0,
      buildRange: 0,
      netID: this.options.netID ?? -1,
      targetNetID: 0,
      flags: TANK_PACKET_FLAGS.EXTENDED_DATA,
      float_var: 0,
      // the client reads the variant delay (ms) from the int32 at offset 20
      itemID: this.options.delay ?? 0,
      posX: 0,
      posY: 0,
      speedX: 0,
      speedY: 0,
      particleID: 0,
      tileX: 0,
      tileY: 0,
      extraDataLength: extendBuf.data.length,
      extraData: extendBuf.data,
    }).parse()!;

    return tank;
  }
}

export interface SpawnOptions {
  spawnType?: "avatar";
  netID?: number;
  userID?: number;
  x?: number;
  y?: number;
  displayName?: string;
  country?: string;
  invis?: number;
  mstate?: number;
  smstate?: number;
  onlineID?: string;
  type?: string;
}

export class VariantHandler {
  constructor(private peer: Peer) {}

  private send(data: Buffer): void {
    try {
      this.peer.send(new Packet(data, PacketKind.Reliable));
    } catch {
      // the peer is already gone; nothing to deliver to
    }
  }

  private createVariantNoNetID(...args: VariantArg[]): Variant {
    return new Variant({ netID: -1, delay: 0 }, args);
  }

  /**
   * Sends a console message to the client.
   */
  public sendOnConsoleMessage(message: string): void {
    const variant = this.createVariantNoNetID("OnConsoleMessage", message);
    const data = variant.parse();

    this.send(data);
  }

  /** Shows a slide-in notification with an icon, message and sound. */
  public sendOnAddNotification(icon: string, message: string, sound: string): void {
    const variant = this.createVariantNoNetID("OnAddNotification", icon, message, sound, 0, 0);
    const data = variant.parse();

    this.send(data);
  }

  /**
   * Spawns an object inside the world.
   * @param options Spawn options or player data.
   */
  public sendOnSpawn(options: SpawnOptions = {}): void {
    const text = new TextParser();
    text.add("spawn", options.spawnType ?? "avatar");
    text.add("netID", options.netID ?? 0);
    text.add("userID", options.userID ?? 0);
    text.add("colrect", 0, 0, 20, 30);
    text.add("posXY", options.x ?? 0, options.y ?? 0);
    // the caller supplies the role-colored name (`Player.formattedName`)
    text.add("name", options.displayName ?? "");
    text.add("country", options.country ?? "");
    text.add("invis", options.invis ?? 0);
    text.add("mstate", options.mstate ?? 0);
    text.add("smstate", options.smstate ?? 0);
    text.add("onlineID", options.onlineID ?? "");
    // only the receiving client's own avatar carries `type|local`
    if (options.type) text.add("type", options.type);

    // the client's line parser expects every entry, including the last one, to end with a newline
    const variant = Variant.from({ delay: -1 }, "OnSpawn", `${text.toString()}\n`);
    const data = variant.parse();

    this.send(data);
  }

  public sendOnDialogRequest(dialogData: string, delay: number = 100): void {
    const variant = Variant.from({ netID: -1, delay }, "OnDialogRequest", dialogData);
    const data = variant.parse();

    this.send(data);
  }

  /** Opens or refreshes a store page. */
  public sendOnStoreRequest(contents: string): void {
    this.send(Variant.from("OnStoreRequest", contents).parse());
  }

  /** Reports the outcome of a store purchase inside the store dialog. */
  public sendOnStorePurchaseResult(message: string): void {
    this.send(Variant.from("OnStorePurchaseResult", message).parse());
  }

  /**
   * Sends OnSetClothing for an avatar.
   * @param skinColor Raw 32-bit skin color exactly as the client expects it (e.g. 0x8295c3ff).
   */
  public sendClothes(targetNetID: number, clothes: PlayerClothes, skinColor: number) {
    const variant = Variant.from(
      { netID: targetNetID },
      "OnSetClothing",
      [clothes.hair, clothes.shirt, clothes.pants],
      [clothes.feet, clothes.face, clothes.hand],
      [clothes.back, clothes.mask, clothes.necklace],
      skinColor >>> 0,
      [clothes.ances, 0.0, 0.0],
    );

    const data = variant.parse();

    this.send(data);
  }

  /**
   * Overrides the client's GDPR/age restrictions. Clients that report
   * `GDPR|1` keep chat disabled until the server confirms the player's age
   * and chat permission; the official server sends this before the logon
   * acceptance.
   */
  public sendOnOverrideGdprFromServer(age = 18, canChat = true): void {
    this.send(Variant.from("OnOverrideGDPRFromServer", int32(age), int32(canChat ? 1 : 0), int32(0), int32(1)).parse());
  }

  /**
   * Accepts the logon: items.dat hash, CDN location and the client settings
   * string. The settings mirror the official server's; `isPayingUser=1` is
   * required because the client restricts chat for non-paying accounts, and
   * `proto` echoes the protocol the client reported.
   */
  public sendSuperMain(protocol = 216) {
    const serverTick = Date.now() >>> 0;

    const settings = [
      `proto=${protocol}`,
      "choosemusic=audio/mp3/about_theme.mp3",
      "active_holiday=0",
      "wing_week_day=0",
      "ubi_week_day=0",
      `server_tick=${serverTick}`,
      "clash_active=0",
      "drop_lavacheck_faster=1",
      "isPayingUser=1",
      "usingStoreNavigation=1",
      "enableInventoryTab=1",
      "bigBackpack=1",
      "",
    ].join("|");

    const anticheat =
      "cc.cz.madkite.freedom org.aqua.gg idv.aqua.bulldog com.cih.gamecih2 com.cih.gamecih com.cih.game_cih cn.maocai.gamekiller com.gmd.speedtime org.dax.attack com.x0.strai.frep com.x0.strai.free org.cheatengine.cegui org.sbtools.gamehack com.skgames.traffikrider org.sbtoods.gamehaca com.skype.ralder org.cheatengine.cegui.xx.multi1458919170111 com.prohiro.macro me.autotouch.autotouch com.cygery.repetitouch.free com.cygery.repetitouch.pro com.proziro.zacro com.slash.gamebuster";

    const cdnServer = serverConfig?.game.cdn_server || serverConfig?.game.default_cdn_server || "growserver-cache.netlify.app";
    const cdnServerPath = serverConfig?.game.cdn_server_path || "growtopia/";

    const variant = Variant.from(
      { netID: -1 },
      "OnSuperMainStartAcceptLogonHrdxs47254722215a",
      itemsModifiedHash,
      cdnServer,
      cdnServerPath,
      anticheat,
      settings,
      playerTributeHash,
    );

    const data = variant.parse();

    this.send(data);
  }

  public sendOnRefreshPlayerTributeData(): void {
    const tank = GameUpdatePacket.from({
      type: TANK_PACKET_TYPE.SEND_PLAYER_TRIBUTE_DATA,
      objectType: 0,
      jumpCount: 0,
      buildRange: 0,
      netID: -1,
      targetNetID: 0,
      flags: TANK_PACKET_FLAGS.EXTENDED_DATA,
      float_var: 0,
      itemID: 0,
      posX: 0,
      posY: 0,
      speedX: 0,
      speedY: 0,
      particleID: 0,
      tileX: 0,
      tileY: 0,
      extraDataLength: playerTributeRaw.length,
      extraData: Array.from(playerTributeRaw),
    }).parse()!;

    this.send(tank);
  }

  public sendOnSendToServer(
    address?: string,
    port?: number,
    playerId: number = 0,
    doorID: string = "",
    logonMode: LOGON_MODE = LOGON_MODE.WELCOME,
    displayName: string = "",
    token?: number,
  ): void {
    let targetPort = port;
    if (!targetPort) {
      const optimalServer = serverManager.getOptimalServer("least_connections");
      targetPort = optimalServer ? optimalServer.port : 17091;
    }

    const targetAddress = address ?? getServerAddress();
    const loginToken = token ?? Math.floor(Math.random() * (1000000 - 10000) + 10000);
    const variant = Variant.from(
      { netID: -1 },
      "OnSendToServer",
      targetPort,
      loginToken,
      playerId,
      `${targetAddress}|${doorID}|`,
      logonMode,
      // shows session username on main menu bottom left
      displayName,
    );

    const data = variant.parse();
    this.send(data);
  }

  public sendSetHasGrowID(isSet: boolean, playerName: string, sessionToken: string): void {
    const variant = this.createVariantNoNetID("SetHasGrowID", int32(isSet ? 1 : 0), playerName, sessionToken);
    const data = variant.parse();
    this.send(data);
  }

  public sendItemData(): void {
    const tank = GameUpdatePacket.from({
      type: TANK_PACKET_TYPE.SEND_ITEM_DATABASE_DATA,
      objectType: 0,
      jumpCount: 0,
      buildRange: 0,
      netID: -1,
      targetNetID: 0,
      flags: TANK_PACKET_FLAGS.EXTENDED_DATA,
      float_var: 0,
      itemID: itemsModifiedRaw.length, // send actual item count so the client could inflate the compressed data
      posX: 0,
      posY: 0,
      speedX: 0,
      speedY: 0,
      particleID: 0,
      tileX: 0,
      tileY: 0,
      extraDataLength: itemsModifiedCompressed.length,
      extraData: Array.from(itemsModifiedCompressed),
    }).parse()!;

    this.send(tank);
  }

  /** Sends any variant to this peer. */
  public sendVariant(variant: Variant): void {
    this.send(variant.parse());
  }

  public sendOnTalkBubble(netID: number, message: string, stacked = true): void {
    this.send(Variant.from("OnTalkBubble", netID, message, 0, stacked ? 1 : 0).parse());
  }

  public sendOnRemove(netID: number, playerId: number): void {
    this.send(Variant.from("OnRemove", `netID|${netID}`, `pId|${playerId}`).parse());
  }

  /**
   * Opens the local trade window for a partner. The client answers with
   * `trade_started|netid|<partnerNetID>`, which starts the actual session.
   */
  public sendOnStartTrade(partnerName: string, partnerNetID: number): void {
    this.send(Variant.from("OnStartTrade", partnerName, int32(partnerNetID)).parse());
  }

  /**
   * Refreshes one side of the trade window. The official server sends every
   * side's status to both clients; the client tells the columns apart by netID.
   * @param netID The avatar net ID of the player that owns this side.
   * @param slotsText Body produced by `formatTradeSlots` in `game/trade`.
   */
  public sendOnTradeStatus(netID: number, ownerName: string, slotsText: string): void {
    this.send(Variant.from("OnTradeStatus", int32(netID), "", `\`o${ownerName}'s offer.\`\``, slotsText).parse());
  }

  /** Closes the trade window on the receiving client. */
  public sendOnForceTradeEnd(): void {
    this.send(Variant.from("OnForceTradeEnd").parse());
  }

  /** Tells the client its friend list changed and should be re-rendered. */
  public sendOnUpdateFriends(): void {
    this.send(Variant.from("OnUpdateFriends").parse());
  }

  /**
   * Delivers a private message (or a friendcast) to the receiving client.
   * @param worldID The sender's current world, or 0 when unknown.
   * @param summary Optional friendcast result line shown to the sender.
   */
  public sendOnFriendMsg(senderName: string, message: string, senderUserID: number, worldID = 0, summary = ""): void {
    this.send(Variant.from("OnFriendMsg", senderName, message, int32(senderUserID), int32(worldID), summary).parse());
  }

  /**
   * Delivers a private message to the receiving client.
   * @param worldID The sender's current world, or 0 when unknown.
   */
  public sendOnMsg(senderName: string, message: string, senderUserID: number, worldID = 0): void {
    this.send(Variant.from("OnMsg", senderName, message, int32(senderUserID), int32(worldID)).parse());
  }

  public sendOnSetCurrentWeather(weatherId: number): void {
    this.send(Variant.from("OnSetCurrentWeather", weatherId).parse());
  }

  public sendOnCountryState(netID: number, state: string): void {
    this.send(Variant.from({ netID }, "OnCountryState", state).parse());
  }

  public sendOnPlayPositioned(file: string, netID: number): void {
    this.send(Variant.from({ netID }, "OnPlayPositioned", file).parse());
  }

  public sendOnSetFreezeState(netID: number, frozen: boolean, delay = 0): void {
    this.send(Variant.from({ netID, delay }, "OnSetFreezeState", frozen ? 1 : 0).parse());
  }

  public sendOnKilled(netID: number): void {
    this.send(Variant.from({ netID }, "OnKilled").parse());
  }

  /**
   * Recolors an avatar that is already in the world; OnSetClothing alone
   * only updates the HUD portrait of an existing avatar.
   */
  public sendOnChangeSkin(netID: number, skinColor: number): void {
    this.send(Variant.from({ netID }, "OnChangeSkin", int32(skinColor | 0)).parse());
  }

  public sendOnSetPos(netID: number, x: number, y: number, delay = 0): void {
    this.send(Variant.from({ netID, delay }, "OnSetPos", [x, y]).parse());
  }

  public sendOnZoomCamera(zoom: number, duration: number): void {
    this.send(Variant.from("OnZoomCamera", [zoom], duration).parse());
  }

  public sendOnFailedToEnterWorld(): void {
    this.send(Variant.from("OnFailedToEnterWorld", 1).parse());
  }

  public sendOnTextOverlay(message: string): void {
    this.send(Variant.from("OnTextOverlay", message).parse());
  }

  /**
   * Updates the gem counter on the HUD.
   */
  public sendOnSetBux(gems: number, skipAnimation = false): void {
    const now = new Date();
    const secondsToday = Math.floor((now.getTime() - new Date(now.getFullYear(), now.getMonth(), now.getDate()).getTime()) / 1000);
    // 5.61+ clients read the gem count as a 64-bit integer
    this.send(Variant.from("OnSetBux", int64(gems), int32(skipAnimation ? 1 : 0), int32(0), [secondsToday, 0, 0]).parse());
  }

  /** Sends the chat emoticon list (name, glyph, unlocked). */
  public sendOnEmoticonDataChanged(): void {
    this.send(Variant.from("OnEmoticonDataChanged", int32(EMOTICON_DATA_VERSION), buildEmoticonData()).parse());
  }

  /** Tells the client today's date for daily features. */
  public sendOnTodaysDate(): void {
    const now = new Date();
    this.send(Variant.from("OnTodaysDate", int32(now.getMonth() + 1), int32(now.getDate()), 0, 0).parse());
  }

  /** Asks the client to request store pricing; the official server sends it at enter_game. */
  public sendOnRequestHoustonPricing(): void {
    this.send(Variant.from("OnRequestHoustonPricing").parse());
  }

  /** Sends a PING_REQUEST game packet; the client answers with PING_REPLY. */
  public sendPingRequest(): void {
    this.send(GameUpdatePacket.create({ type: TANK_PACKET_TYPE.PING_REQUEST }).parse()!);
  }

  /**
   * Tells the client (5.47+) which of its features are on. Without this the
   * client treats the account as being in the tutorial and refuses to leave
   * the world ("you must complete the tutorial first"). The payload is
   * `[count, ...flags]` base64 encoded; the default list mirrors the official
   * server's login payload (see `LOGIN_FEATURE_FLAGS`).
   */
  public sendOnSetFeatureEnableFlags(flags: readonly CLIENT_FEATURE_FLAG[] = LOGIN_FEATURE_FLAGS): void {
    const payload = Buffer.from([flags.length, ...flags]).toString("base64");
    this.send(Variant.from("OnSetFeatureEnableFlags", payload).parse());
  }

  /**
   * Sends the full backpack (SEND_INVENTORY_STATE). Equipped items carry bit 8 of the amount.
   */
  public sendInventoryState(inventory: PlayerInventory): void {
    const buffer = new ExtendBuffer(0);
    buffer.writeU8(0x1);
    buffer.writeU32(inventory.max);
    buffer.writeU16(inventory.items.size);
    for (const [itemId, amount] of inventory.items) {
      buffer.writeU16(itemId);
      buffer.writeU16(inventory.isEquipped(itemId) ? amount | (1 << 8) : amount);
    }

    const tank = GameUpdatePacket.create({
      type: TANK_PACKET_TYPE.SEND_INVENTORY_STATE,
      netID: -1,
      extraData: buffer.data,
    }).parse()!;
    this.send(tank);
  }

  /**
   * Adds or removes items from the client's backpack view (MODIFY_ITEM_INVENTORY).
   * A positive delta adds, a negative one removes.
   */
  public sendModifyItemInventory(itemId: number, delta: number): void {
    if (delta === 0) return;
    const tank = GameUpdatePacket.create({
      type: TANK_PACKET_TYPE.MODIFY_ITEM_INVENTORY,
      netID: 0,
      itemID: itemId,
      jumpCount: delta < 0 ? -delta : 0,
      buildRange: delta > 0 ? delta : 0,
    }).parse()!;
    this.send(tank);
  }

  /**
   * Builds the SET_CHARACTER_STATE packet for a player: modifiers, punch id and
   * the default movement values.
   */
  public buildCharacterState(netID: number, stats: CharacterStats, extraState = 0, punchId = stats.punchType): Buffer {
    const tank = GameUpdatePacket.create({
      type: TANK_PACKET_TYPE.SET_CHARACTER_STATE,
      netID,
      itemID: stats.charState | extraState,
      posX: stats.speed,
      posY: stats.punchPower,
      speedX: stats.accel,
      speedY: stats.gravity,
    }).parse()!;

    // byte layout after the 4-byte packet type header
    tank.writeUInt8(punchId & 0xff, 4 + 1); // objectType: punch effect id
    tank.writeUInt8(Math.min(255, stats.buildRange), 4 + 2); // jumpCount: build range
    tank.writeUInt8(Math.min(255, stats.punchRange), 4 + 3); // buildRange: punch range
    tank.writeFloatLE(stats.waterSpeed, 4 + 16); // float_var: water speed
    return tank;
  }

  /**
   * Shows the world select menu: the most populated worlds plus the player's
   * recently visited ones.
   */
  public sendOnRequestWorldSelectMenu(recentWorlds: string[] = [], delay = 0, homeWorld: string | null = null, playerId?: number): void {
    const worlds = worldManager.worlds.toArray().map((world) => ({
      name: world.name,
      players: world.players.length,
      signalJammed: world.signalJammed,
      ownerPlayerId: world.getOwnerPlayerId(),
    }));
    const markup = buildWorldSelectMarkup(worlds, { recentWorlds, homeWorld, playerId });
    const variant = Variant.from({ netID: -1, delay }, "OnRequestWorldSelectMenu", markup);
    this.send(variant.parse());

    const online = serverManager.getTotalPlayersCount();
    this.send(Variant.from({ delay }, "OnConsoleMessage", `Where would you like to go? (\`w${online}\`\` online)`).parse());
  }

  public sendGazette(homeWorld: string | null = null, playerId?: number, recentWorlds: string[] = []): void {
    this.sendOnRequestWorldSelectMenu(recentWorlds, 0, homeWorld, playerId);

    const gazette = new DialogBuilder()
      .defaultColor()
      .addLabelWithIcon("`wThe GrowServer Gazette``", "5016", "big")
      .addSpacer("small")
      .raw("add_image_button||growserver/interface/banner.rttex|bannerlayout|||\n")
      .addTextBox("Welcome to GrowServer")
      .addQuickExit()
      .endDialog("gazzette_end", "Cancel", "Ok")
      .str();

    const variant = Variant.from({ netID: -1, delay: 100 }, "OnDialogRequest", gazette);
    const data = variant.parse();
    this.send(data);
  }
}
