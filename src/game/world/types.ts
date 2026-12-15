import type { LockPermission } from "./constants";

/** Per-tile data kept by the server. Only the fields a tile needs are set. */
export interface TileData {
  /** Persistent MAGPLANT storage and access settings. */
  magplant?: {
    instanceId: string;
    itemId: number;
    count: number;
    collecting?: boolean;
    planting?: boolean;
  };
  fg: number;
  bg: number;
  x: number;
  y: number;
  flags: number;
  lock?: LockParent;
  lockedBy?: LockChild;
  worldLockData?: WorldLockData;
  door?: Door;
  sign?: Sign;
  heartMonitor?: HeartMonitor;
  /** Etched achievement shown on an Achievement Block (`0x7f` = none). */
  achievementBlock?: { achievementId: number };
  /** Accumulated punch damage; 1 equals one fist hit. */
  damage?: number;
  /** Timestamp (ms) after which `damage` resets to 0. */
  resetStateAt?: number;
  tree?: Tree;
  dice?: Dice;
  displayBlock?: DisplayBlock;
  vending?: Vending;
  vip?: VipEntrance;
  weatherSettings?: WeatherSettings;
  xenonite?: XenoniteSettings;
  provider?: {
    plantedAt: number;
  };
  charger?: {
    chargedAt: number;
    hasGeiger: boolean;
  };
  /** Water environment marked by a drill/detonator on the block under water. */
  fishingWater?: "ice" | "radioactive";
  /** Baited lobster trap. */
  trap?: {
    baitId: number;
    startedAt: number;
    readyAt: number;
  };
  /** Fish Tank Port with stored fish. */
  fishTank?: {
    fishes: Array<{ id: number; weight: number }>;
    glowing?: boolean;
  };
  /** Training Port for fish training. */
  trainingPort?: {
    fishId: number;
    weight: number;
    level: number;
    exp: number;
    status: number;
    lastFed: number;
    hunger?: number;
    /** Hunger at the most recent feeding, for stable offline decay. */
    hungerAtLastFed?: number;
    isSick?: boolean;
    isDead?: boolean;
  };
  /** Active cooking oven state. */
  oven?: OvenData;
  /** Mailbox letters (persisted). */
  mailbox?: { letters: MailboxLetter[] };
  /** Bulletin board entries and moderation options. */
  bulletin?: { entries: BulletinEntry[]; nextId: number };
  /** Mannequin label and 9 clothing item ids. */
  mannequin?: { label: string; clothes: number[] };
  /** Security camera log and flag bits. */
  camera?: { flags: number; logs: CameraLogEntry[]; nextLogId?: number };
  /** Donation box contents and cooldown. */
  donationBox?: { gifts: DonationGift[]; minRarity?: number; warmupAt?: number; lastDonorId?: number; lastDonatedAt?: number };
  /** Display shelf: 4 display slots (item ids). */
  displayShelf?: { slots: number[] };
  /** Storage block contents. */
  storageBlock?: { items: TileItemStack[] };
  /** Spotlight lit player (netID in `ownerId`, persistent id in `ownerPlayerId`). */
  spotlight?: { ownerId?: number; ownerPlayerId?: number };
  /** Tomb robber configuration. */
  tombRobber?: TombRobberData;
  /** Solar collector settings and charge. */
  solar?: { flags: number; charge: number; lastChargeAt: number };
  /** Steam organ instrument and note selection. */
  steamOrgan?: { instrument: number; note: number };
  /** Steam engine remaining charge timer. */
  steamEngine?: { charge: number; lastChargeAt: number };
  /** DNA extractor/processor state. */
  dna?: { extractorItem?: number; samples?: number[]; result?: number; progress?: number };
  /** Fish wall mount state. */
  fishMount?: { name?: string; fishId?: number; weight?: number };
  /** Painting easel state. */
  artCanvas?: { itemId?: number; label?: string };
  /** Prize ladder ladder progress. */
  prizeLadder?: { level?: number; tokens?: number; prize?: number };
  /** Present goblin state. */
  presentGoblin?: { done?: boolean; startedAt?: number };
  /** Ticket booth credit. */
  ticketBooth?: { credit?: number };
  /** Super music sheet. */
  superMusic?: { text?: string; volume?: number };
  /** Generic counter for tile interactions (food grinder uses, etc.). */
  counter?: number;
}

export interface TombRobberData {
  name?: string;
  items?: string;
  flags?: number;
}

export interface OvenIngredient {
  /** Ingredient item ID. */
  itemId: number;
  /** Elapsed Low-Heat equivalent milliseconds when the ingredient was added. */
  timeAddedMs: number;
}

export interface OvenData {
  /** Heat level: 0 = off, 1 = Low (1x), 2 = Med (2x), 3 = High (3x). */
  tempLevel: number;
  /** Timestamp (ms) when the oven was started. */
  startedAt: number;
  /** Player ID of the chef cooking on this oven. */
  chefPlayerId: number;
  /** NetID of the chef when cooking started (for positioned bubbles). */
  chefNetId: number;
  /** Main ingredients placed in the oven. */
  ingredients: OvenIngredient[];
  /** Spices added during cooking. */
  spices: {
    salt: number;
    pepper: number;
    sugar: number;
  };
  /** Last Low-Heat equivalent second processed by the cooking tick. */
  lastTickSec: number;
}

/**
 * Settings of a Xenonite Crystal: the official force/block flag words of its
 * tile extra data. `flags` (u8) covers Double Jump, High Jump, Strong Punch and
 * Speedy; `flags2` (u32) covers Heat Resist, Long Punch, Long Build and the
 * powerup block.
 */
export interface XenoniteSettings {
  /** Force/block bits for Double Jump, High Jump, Strong Punch and Speedy. */
  flags: number;
  /** Force/block bits for Heat Resist, Long Punch, Long Build, powerups. */
  flags2: number;
}

/** Players allowed through a VIP Entrance besides the lock's owner and admins. */
export interface VipEntrance {
  playerIds: number[];
}

/** Settings of the weather machines that have a wrench dialog. */
export interface WeatherSettings {
  /** Background block (Weather Machine - Background) or item to rain down (Stuff). */
  itemId?: number;
  /** Stuff: fall speed, -500..500. */
  gravity?: number;
  /** Stuff: spin the falling items. */
  spin?: boolean;
  /** Stuff: invert the sky colors. */
  invert?: boolean;
  /** Heatwave: sky color channels, 0..255. */
  red?: number;
  green?: number;
  blue?: number;
}

export interface Vending {
  itemId: number;
  count: number;
  /** > 0: world locks per item. < 0: items per world lock. 0: not for sale. */
  price: number;
  earned: number;
}

export interface BlockPosition {
  x: number;
  y: number;
}

export interface DroppedItem {
  id: number;
  amount: number;
  block: BlockPosition;
  x: number;
  y: number;
  uid: number;
}

export interface Dropped {
  uid: number;
  items: DroppedItem[];
}

export interface WeatherData {
  id: number;
}

/** Serializable world state, stored as compressed JSON in `data/worlds/`. */
export interface WorldData {
  name: string;
  width: number;
  height: number;
  blocks: TileData[];
  dropped: Dropped;
  weather: WeatherData;
  /** Block index of the world lock, if any. */
  worldLockIndex?: number;
}

/** A tile owned by an area lock: the lock's position. */
export interface LockChild {
  parentX: number;
  parentY: number;
}

export interface WorldLockData {
  bpm: number;
  customMusicBlocksDisabled: boolean;
  invisMusicBlocks: boolean;
  minLevel: number;
}

/** The lock tile itself. */
export interface LockParent {
  ownerPlayerId: number;
  adminLimited: boolean;
  adminIds: number[];
  /** Block indexes this lock owns. */
  ownedTiles: number[];
  ignoreEmptyAir: boolean;
  permission: LockPermission;
}

export interface Door {
  label?: string;
  /** `WORLDNAME:ID`, `:ID` or empty. */
  destination?: string;
  id?: string;
  /** Passworded door secret (stored on the tile). */
  password?: string;
  /** Random/mystery door destination pool (`WORLDNAME:ID` or `WORLDNAME`). */
  doors?: string[];
  /** Gateway public flag is stored in TileFlags.PUBLIC. */
}

export interface MailboxLetter {
  senderId: number;
  senderName: string;
  text: string;
  createdAt: number;
}

export interface BulletinEntry {
  id: number;
  authorId: number;
  authorName: string;
  text: string;
  createdAt: number;
}

export interface CameraLogEntry {
  id?: number;
  authorId?: number;
  authorName?: string;
  text: string;
  createdAt: number;
}

export interface TileItemStack {
  itemId: number;
  count: number;
}

export interface DonationGift extends TileItemStack {
  text: string;
  senderId: number;
  senderName: string;
  createdAt: number;
}

export interface Sign {
  label?: string;
}

export interface Tree {
  fruit: number;
  fruitCount: number;
  fullyGrownAt: number;
  plantedAt: number;
  isSpliced: boolean;
}

export interface HeartMonitor {
  playerId: number;
  /** Owner display name at placement time, so the tile serializes without a lookup. */
  name?: string;
}

export interface DisplayBlock {
  displayedItem: number;
}

export interface Dice {
  symbol: number;
  lastRollTime: number;
}
