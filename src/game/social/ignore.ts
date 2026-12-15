import type { Player } from "../player";

/**
 * Mirrors `GameWorld::SendFunctionCallToAllExceptIgnored`: the sender always
 * sees their own message, everyone else skips senders they ignore.
 */
export function hidesSender(recipient: Player, senderPlayerId: number): boolean {
  return recipient.playerId !== senderPlayerId && recipient.ignores.has(senderPlayerId);
}
