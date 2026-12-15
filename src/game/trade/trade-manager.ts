import { Collection } from "../../utils/collection";
import { logger } from "../../utils/logger";
import { DialogBuilder } from "../../utils/dialog-builder";
import { Variant } from "../packets/variants";
import { getItem } from "../item/item-utils";
import type { Player, PlayerClothes } from "../player";
import {
  MAX_TRADE_SLOTS,
  TRADE_ACCEPT_DELAY_MS,
  TRADE_OPERATION_COOLDOWN_MS,
  createTradeSide,
  formatTradeSlots,
  type TradeSession,
  type TradeSide,
  type TradeSlot,
} from "./trade-types";

interface InventorySnapshot {
  items: Map<number, number>;
  clothes: PlayerClothes;
}

/**
 * Two-party trade state machine. Sessions live in memory only; the offered
 * items stay in each backpack until the deal is accepted, mirroring the
 * official `TradeManager`.
 */
export class TradeManager {
  private sessions: Collection<string, TradeSession> = new Collection();

  /** Whether the player is currently part of a trade. */
  public isTrading(player: Player): boolean {
    return this.sessions.has(player.id);
  }

  /**
   * Sends `OnStartTrade` when the player presses the wrench menu's Trade
   * button. The client answers with `trade_started|netid|...`.
   */
  public openWindow(player: Player, target: Player): void {
    if (target === player) return;
    player.variants.sendOnStartTrade(target.displayName, target.netID);
  }

  /** Establishes the session after the client's `trade_started` action. */
  public start(player: Player, targetNetID: number): void {
    const world = player.world;
    if (!world) return;

    const target = world.players.find((other) => other.netID === targetNetID && other !== player);
    if (!target) {
      player.variants.sendOnTextOverlay("That person left!!");
      return;
    }

    const current = this.getSession(player);
    if (current) {
      if (this.otherPlayer(current, player) === target) {
        this.sendStatus(current, true);
        return;
      }
      this.cancel(player);
    }

    if (this.getSession(target)) {
      player.variants.sendOnForceTradeEnd();
      player.variants.sendOnTextOverlay(`${target.displayName} is trading with someone else now!`);
      return;
    }

    const session: TradeSession = { a: player, b: target, sides: new Collection() };
    const now = Date.now();
    session.sides.set(player.id, createTradeSide(now));
    session.sides.set(target.id, createTradeSide(now));
    this.sessions.set(player.id, session);
    this.sessions.set(target.id, session);

    this.sendStatus(session, true);

    target.variants.sendOnConsoleMessage(
      "`#TRADE ALERT:`` `w" +
        player.formattedName +
        "`` wants to trade with you!  To start, use the `wWrench`` on that person's wrench icon, or type `w/trade " +
        player.displayName +
        "``",
    );
    world.playSfx("audio/cash_register.wav");
  }

  /** Handles `mod_trade|itemID|` and the `trade_item` quantity dialog. */
  public addItem(player: Player, itemId: number, count: number, allowDialog: boolean): void {
    const session = this.getSession(player);
    if (!session) return;
    const side = this.sideOf(session, player);
    if (side.locked) return;

    const owned = player.inventory.getAmount(itemId);
    const item = getItem(itemId);
    if (!item || owned <= 0 || count <= 0) return;

    if (allowDialog && count <= 1 && owned > 1) {
      this.sendQuantityDialog(player, itemId, owned);
      return;
    }

    const existing = side.slots.findIndex((slot) => slot.itemId === itemId);
    if (existing === -1 && side.slots.length >= MAX_TRADE_SLOTS) {
      player.variants.sendOnTextOverlay("Can't add another item!");
      return;
    }
    if (!this.passThrottle(player, side)) return;

    const slot: TradeSlot = { itemId, count: Math.min(count, owned) };
    if (existing === -1) side.slots.push(slot);
    else side.slots[existing] = slot;
    this.afterChange(session, player, "added", slot);
  }

  /** Handles `rem_trade|itemID|`. */
  public removeItem(player: Player, itemId: number): void {
    const session = this.getSession(player);
    if (!session) return;
    const side = this.sideOf(session, player);
    if (side.locked) return;

    const index = side.slots.findIndex((slot) => slot.itemId === itemId);
    if (index === -1) return;
    if (!this.passThrottle(player, side)) return;

    const [slot] = side.slots.splice(index, 1);
    if (slot) this.afterChange(session, player, "removed", slot);
  }

  /** Handles `trade_lock|status|<0/1>`. */
  public setLock(player: Player, locked: boolean): void {
    const session = this.getSession(player);
    if (!session) return;
    this.sideOf(session, player).locked = locked;
    this.sendStatus(session, false);
  }

  /** Handles `trade_accept|status|<0/1>`. */
  public setAccept(player: Player, accepted: boolean): void {
    const session = this.getSession(player);
    if (!session) return;

    const side = this.sideOf(session, player);
    const other = this.otherPlayer(session, player);
    const otherSide = this.sideOf(session, other);

    if (!accepted) {
      side.accepted = false;
      this.sendStatus(session, false);
      return;
    }

    if (side.accepted) return;
    if (Date.now() < side.acceptDelayUntil) {
      this.sendStatus(session, false);
      return;
    }
    side.accepted = true;

    if (otherSide.accepted) {
      this.finalize(session);
      return;
    }

    player.variants.sendOnTextOverlay("`6[``Trade accepted, waiting for other player to accept`6]``");
    other.variants.sendOnTextOverlay("`6[``Trade accepted by other player, waiting for you`6]``");
    this.sendStatus(session, false);
  }

  /** Handles `trade_cancel` and the wrench menu's cancel path. */
  public cancel(player: Player): void {
    const session = this.getSession(player);
    if (!session) return;
    const other = this.otherPlayer(session, player);
    other.variants.sendOnTextOverlay(`${player.displayName} has canceled the trade`);
    this.closeSession(session);
  }

  /** Closes any trade the player is part of, e.g. when leaving a world. */
  public onPlayerLeft(player: Player): void {
    const session = this.sessions.get(player.id);
    if (!session) return;
    const other = this.otherPlayer(session, player);
    this.sessions.delete(session.a.id);
    this.sessions.delete(session.b.id);
    other.variants.sendOnTextOverlay(`${player.displayName} has canceled the trade`);
    other.variants.sendOnForceTradeEnd();
  }

  // ---------------------------------------------------------------------------
  // internals
  // ---------------------------------------------------------------------------

  private getSession(player: Player): TradeSession | undefined {
    const session = this.sessions.get(player.id);
    if (!session) return undefined;
    if (session.a.world !== session.b.world || session.a.world === null || session.b.world === null) {
      this.closeSession(session);
      return undefined;
    }
    return session;
  }

  private sideOf(session: TradeSession, player: Player): TradeSide {
    const side = session.sides.get(player.id);
    if (!side) throw new Error("trade session without a side");
    return side;
  }

  private otherPlayer(session: TradeSession, player: Player): Player {
    return session.a === player ? session.b : session.a;
  }

  private passThrottle(player: Player, side: TradeSide): boolean {
    const now = Date.now();
    if (now < side.lastOperationAt) {
      player.variants.sendOnTextOverlay("Slow down!  Please wait a second between adding and removing items");
      return false;
    }
    side.lastOperationAt = now + TRADE_OPERATION_COOLDOWN_MS;
    return true;
  }

  /** Resets both accept flags after a change and refreshes both windows. */
  private afterChange(session: TradeSession, owner: Player, action: "added" | "removed", slot: TradeSlot): void {
    this.otherPlayer(session, owner).variants.sendOnConsoleMessage(tradeChangeMessage(owner, action, slot));

    const now = Date.now();
    for (const player of [session.a, session.b]) {
      const side = this.sideOf(session, player);
      side.accepted = false;
      side.acceptDelayUntil = now + TRADE_ACCEPT_DELAY_MS;
      player.variants.sendOnTextOverlay("The deal has changed");
      player.sendSfx("audio/tile_removed.wav");
    }
    this.sendStatus(session, true);
  }

  /** Sends each side's offer to both clients, the way `SendFullTradeStatus` does. */
  private sendStatus(session: TradeSession, resetLocks: boolean): void {
    for (const owner of [session.a, session.b]) {
      const text = formatTradeSlots(this.sideOf(session, owner), resetLocks);
      for (const viewer of [session.a, session.b]) {
        viewer.variants.sendOnTradeStatus(owner.netID, owner.formattedName, text);
      }
    }
  }

  private sendQuantityDialog(player: Player, itemId: number, owned: number): void {
    const item = getItem(itemId);
    const dialog = new DialogBuilder()
      .defaultColor()
      .addLabelWithIcon(`\`2Trade\`\` \`w${item?.name ?? itemId}\`\``, itemId, "big")
      .addTextBox("`2Trade how many?`")
      .addInputBox("count", "", owned, 5)
      .embed("itemID", itemId)
      .endDialog("trade_item", "Cancel", "OK");
    player.variants.sendOnDialogRequest(dialog.str());
  }

  private finalize(session: TradeSession): void {
    const { a, b } = session;
    const giveA = this.sideOf(session, a).slots;
    const giveB = this.sideOf(session, b).slots;

    for (const [owner, give] of [
      [a, giveA],
      [b, giveB],
    ] as const) {
      for (const slot of give) {
        if (owner.inventory.getAmount(slot.itemId) < slot.count) {
          this.abort(session, "`4Oop - Items missing from trade!``");
          return;
        }
      }
    }

    if (!simulateInventory(a, giveA, giveB)) {
      this.abort(session, `${a.displayName} needs more backpack room first!`);
      return;
    }
    if (!simulateInventory(b, giveB, giveA)) {
      this.abort(session, `${b.displayName} needs more backpack room first!`);
      return;
    }

    const snapA = snapshotInventory(a);
    const snapB = snapshotInventory(b);

    for (const slot of giveA) a.inventory.removeItem(slot.itemId, slot.count);
    for (const slot of giveB) b.inventory.removeItem(slot.itemId, slot.count);

    let ok = true;
    for (const slot of giveA) {
      if (b.inventory.addItem(slot.itemId, slot.count) !== slot.count) ok = false;
    }
    for (const slot of giveB) {
      if (a.inventory.addItem(slot.itemId, slot.count) !== slot.count) ok = false;
    }

    if (!ok) {
      restoreInventory(a, snapA);
      restoreInventory(b, snapB);
      this.abort(session, "`4Trade Aborted for some reason!``");
      return;
    }

    a.sendInventory();
    b.sendInventory();
    a.sendClothesToWorld();
    b.sendClothesToWorld();
    a.scheduleInventorySave();
    b.scheduleInventorySave();

    const lineA = `\`1${a.displayName} traded ${describeSlots(giveA)} to ${b.displayName}.\`\``;
    const lineB = `\`1${b.displayName} traded ${describeSlots(giveB)} to ${a.displayName}.\`\``;
    const world = a.world;
    if (world) {
      world.broadcastVariant(Variant.from({ netID: -1 }, "OnConsoleMessage", lineA));
      world.broadcastVariant(Variant.from({ netID: -1 }, "OnConsoleMessage", lineB));
      world.playPositioned("audio/keypad_hit.wav", a.netID);
    }

    logger.info({ a: a.displayName, b: b.displayName }, "trade completed");
    this.closeSession(session);
    void import("../achievements").then(({ achievementManager }) => {
      void achievementManager.record(a, "trade");
      void achievementManager.record(b, "trade");
    });
  }

  private abort(session: TradeSession, message: string): void {
    for (const player of [session.a, session.b]) player.variants.sendOnTextOverlay(message);
    this.closeSession(session);
  }

  private closeSession(session: TradeSession): void {
    for (const player of [session.a, session.b]) player.variants.sendOnForceTradeEnd();
    this.sessions.delete(session.a.id);
    this.sessions.delete(session.b.id);
  }
}

function maxStackOf(itemId: number): number {
  return getItem(itemId)?.maxAmount || 200;
}

/** `true` when `count` is a non-stackable item weight (the official "lb." suffix). */
function isWeighted(itemId: number): boolean {
  return getItem(itemId)?.type === 64;
}

function tradeChangeMessage(owner: Player, action: "added" | "removed", slot: TradeSlot): string {
  const item = getItem(slot.itemId);
  const amount = isWeighted(slot.itemId) ? `${slot.count}lb.` : `${slot.count}`;
  return `\`1TRADE CHANGE: \`\` ${owner.tankIDName} ${action} \`w${amount}\`\` ${item?.name ?? slot.itemId}`;
}

function describeSlots(slots: TradeSlot[]): string {
  if (slots.length === 0) return "nothing";
  return slots.map((slot) => `${slot.count}${isWeighted(slot.itemId) ? "lb." : ""} ${getItem(slot.itemId)?.name ?? slot.itemId}`).join(", ");
}

/**
 * Returns the backpack contents after the exchange, or `undefined` when the
 * receiver can no longer hold a stack or has no free slot left.
 */
function simulateInventory(player: Player, give: TradeSlot[], receive: TradeSlot[]): Map<number, number> | undefined {
  const items = new Map(player.inventory.items);

  for (const slot of give) {
    const owned = items.get(slot.itemId) ?? 0;
    if (owned < slot.count) return undefined;
    const left = owned - slot.count;
    if (left <= 0) items.delete(slot.itemId);
    else items.set(slot.itemId, left);
  }

  for (const slot of receive) {
    const total = (items.get(slot.itemId) ?? 0) + slot.count;
    if (total > maxStackOf(slot.itemId)) return undefined;
    items.set(slot.itemId, total);
  }

  return items.size > player.inventory.max ? undefined : items;
}

function snapshotInventory(player: Player): InventorySnapshot {
  return { items: new Map(player.inventory.items), clothes: { ...player.inventory.clothes } };
}

function restoreInventory(player: Player, snapshot: InventorySnapshot): void {
  player.inventory.items.clear();
  for (const [id, amount] of snapshot.items) player.inventory.items.set(id, amount);
  player.inventory.clothes = { ...snapshot.clothes };
}

export const tradeManager = new TradeManager();
