import type { Collection } from "../../utils/collection";
import type { Player } from "../player";

/** Maximum number of item stacks one side can offer. */
export const MAX_TRADE_SLOTS = 4;
/** Minimum delay between two add/remove operations on the same side. */
export const TRADE_OPERATION_COOLDOWN_MS = 500;
/** The accept button is ignored during this window after a change. */
export const TRADE_ACCEPT_DELAY_MS = 2000;

export interface TradeSlot {
  itemId: number;
  count: number;
}

/** State of one side of an open trade. */
export interface TradeSide {
  slots: TradeSlot[];
  accepted: boolean;
  locked: boolean;
  /** Timestamp (ms) before which a new add/remove operation is rejected. */
  lastOperationAt: number;
  /** Timestamp (ms) before which an accept is ignored. */
  acceptDelayUntil: number;
}

export interface TradeSession {
  a: Player;
  b: Player;
  /** Per-player side, keyed by `Player.id`. */
  sides: Collection<string, TradeSide>;
}

export function createTradeSide(now: number): TradeSide {
  return {
    slots: [],
    accepted: false,
    locked: false,
    lastOperationAt: 0,
    acceptDelayUntil: now + TRADE_ACCEPT_DELAY_MS,
  };
}

/**
 * Serializes one side for `OnTradeStatus`, mirroring the official server's
 * `GetSlotsAndStatusAsTextToSend`.
 */
export function formatTradeSlots(side: TradeSide, resetLocks: boolean, acceptedOverride?: boolean): string {
  let text = "";
  for (const slot of side.slots) {
    if (slot.itemId === 0 || slot.count <= 0) continue;
    text += `add_slot|${slot.itemId}|${slot.count}\n`;
  }
  const accepted = acceptedOverride ?? side.accepted;
  text += `locked|${side.locked ? 1 : 0}\n`;
  if (resetLocks) text += "reset_locks|1\n";
  text += `accepted|${accepted ? 1 : 0}\n`;
  return text;
}
