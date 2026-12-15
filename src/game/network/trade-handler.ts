import type { TextParser } from "../../utils/text-parser";
import type { Player } from "../player";
import { tradeManager } from "../trade";
import { registerDialog } from "./dialog-handler";

/** `action|trade_started|netid|<target>|` — the client opened the trade window. */
export function handleTradeStarted(player: Player, action: TextParser): void {
  tradeManager.start(player, action.getInt("netid", 0, 0));
}

/** `action|mod_trade|itemID|<id>|` — offer one stack. */
export function handleTradeAdd(player: Player, action: TextParser): void {
  tradeManager.addItem(player, action.getInt("itemID", 0, 0), 1, true);
}

/** `action|rem_trade|itemID|<id>|` — take a stack back. */
export function handleTradeRemove(player: Player, action: TextParser): void {
  tradeManager.removeItem(player, action.getInt("itemID", 0, 0));
}

/** `action|trade_lock|status|<0/1>|` */
export function handleTradeLock(player: Player, action: TextParser): void {
  tradeManager.setLock(player, action.getInt("status", 0, 0) !== 0);
}

/** `action|trade_accept|status|<0/1>|` */
export function handleTradeAccept(player: Player, action: TextParser): void {
  tradeManager.setAccept(player, action.getInt("status", 0, 0) !== 0);
}

/** `action|trade_cancel|` — the client closed the window. */
export function handleTradeCancel(player: Player): void {
  tradeManager.cancel(player);
}

registerDialog("trade_item", (player, action) => {
  tradeManager.addItem(player, action.getInt("itemID", 0, 0), action.getInt("count", 0, 0), false);
});
