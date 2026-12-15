import { logger } from "../../utils/logger";
import { Collection } from "../../utils/collection";
import { PlayerDB } from "../../database/services/player-db";
import { ReportDB } from "../../database/services/social-db";
import type { PlayerRecord, PlayerRecordUpdate } from "../../database/tables";
import type { Player } from "../player";
import { serverManager } from "../server/server-manager";
import { Variant } from "../packets/variants";
import { PUNISH_ACTIONS, type PunishAction, type ReportedWorldSummary } from "./moderation-types";

/** A player resolved by `/punish`, online or from the database. */
export interface ModerationTarget {
  id: number;
  name: string;
  displayName: string;
  online: Player | undefined;
}

const PERMANENT_EXPIRY = "9999-12-31T23:59:59.999Z";
const DAY_MS = 86_400_000;
const REPORT_REASON_MAX = 32;

/** Cleans a report reason: strips color codes/newlines and caps it at 32 characters. */
export function cleanReportReason(reason: string): string {
  return reason
    .replace(/`./g, "")
    .replace(/[\r\n|]+/g, " ")
    .trim()
    .slice(0, REPORT_REASON_MAX);
}

/** Reports, moderator inbox and punish actions. */
export class ModerationManager {
  public onlinePlayer(playerId: number): Player | undefined {
    return serverManager.players.find((player) => player.playerId === playerId);
  }

  /** Resolves an online or offline player from a numeric id or a name/prefix. */
  public async resolveTarget(query: string): Promise<ModerationTarget | undefined> {
    const clean = query.replace(/^[@/]/, "").trim();
    if (!clean) return undefined;

    const lower = clean.toLowerCase();
    const online = serverManager.players.find(
      (player) => String(player.playerId) === clean || player.tankIDName.toLowerCase() === lower || player.displayName.toLowerCase() === lower,
    );
    if (online) {
      return { id: online.playerId, name: online.tankIDName, displayName: online.displayName, online };
    }

    if (/^\d+$/.test(clean)) {
      const record = await PlayerDB.getById(Number.parseInt(clean, 10));
      if (record) return this.fromRecord(record);
    }

    const byName = await PlayerDB.getByName(clean);
    if (byName) return this.fromRecord(byName);
    const byDisplayName = await PlayerDB.getByDisplayName(clean);
    if (byDisplayName) return this.fromRecord(byDisplayName);

    const prefix = serverManager.players.find(
      (player) => player.tankIDName.toLowerCase().startsWith(lower) || player.displayName.toLowerCase().startsWith(lower),
    );
    if (prefix) {
      return { id: prefix.playerId, name: prefix.tankIDName, displayName: prefix.displayName, online: prefix };
    }
    return undefined;
  }

  /** Returns false when the player has build/ownership access to the world they are in. */
  public hasWorldAccess(player: Player): boolean {
    const world = player.world;
    if (!world) return false;
    if (player.isDeveloper) return true;
    const owner = world.getOwnerPlayerId();
    return (owner !== undefined && owner === player.playerId) || world.isWorldAdmin(player.playerId);
  }

  /** Files a world report; the caller has already opened the reason dialog. */
  public async reportWorld(player: Player, rawReason: string): Promise<void> {
    const world = player.world;
    if (!world) return;

    if (this.hasWorldAccess(player)) {
      player.sendTextBubble("You have access to this world, so you'd be reporting yourself...");
      return;
    }
    if (player.isMutedNow() || player.state.isMuted) return;

    const reason = cleanReportReason(rawReason);
    const duplicate = await ReportDB.findOpenDuplicate(player.playerId, world.name, 0);
    if (duplicate) {
      player.sendTextBubble("You have already reported this world.");
      return;
    }

    await ReportDB.create({
      reporterPlayerId: player.playerId,
      targetPlayerId: 0,
      targetName: "",
      reason,
      worldName: world.name,
    });
    logger.info({ playerId: player.playerId, player: player.tankIDName, world: world.name, reason }, "world reported");
    player.sendTextBubble("Thank you for your report. Now leave this world so you don't get punished along with the scammers!");
  }

  /** Removes a moderator's open reports for a world or the reporter's own report. */
  public async unreportWorld(player: Player): Promise<void> {
    const world = player.world;
    if (!world) return;

    if (player.isModerator) {
      const removed = await ReportDB.resolveOpenForWorld(world.name, player.playerId);
      player.variants.sendOnConsoleMessage(removed > 0 ? "Removed all reports on this world." : "No reports on this world.");
      return;
    }

    const removed = await ReportDB.removeForReporter(player.playerId, world.name);
    player.variants.sendOnConsoleMessage(removed > 0 ? "Your report for this world has been removed." : "You haven't reported this world.");
  }

  /** Groups open world reports by world name, most reported first. */
  public async listReportedWorlds(limit = 50): Promise<ReportedWorldSummary[]> {
    const reports = await ReportDB.listOpen(500);
    const counts: Collection<string, number> = new Collection();
    for (const report of reports) {
      if (!report.world_name || report.target_player_id !== 0) continue;
      counts.set(report.world_name, (counts.get(report.world_name) ?? 0) + 1);
    }
    return [...counts.entries()]
      .map(([name, count]) => ({ name, count }))
      .sort((a, b) => b.count - a.count || a.name.localeCompare(b.name))
      .slice(0, limit);
  }

  /** Files a report against another player from the wrench menu or `/playerreport`. */
  public async reportPlayer(player: Player, targetId: number, targetName: string, rawReason: string): Promise<void> {
    if (targetId === player.playerId) {
      player.sendTextBubble("You can't report yourself.");
      return;
    }
    const worldName = player.world?.name ?? "";
    const duplicate = await ReportDB.findOpenDuplicate(player.playerId, worldName, targetId);
    if (duplicate) {
      player.sendTextBubble("You have already reported that player.");
      return;
    }
    const reason = cleanReportReason(rawReason);
    await ReportDB.create({
      reporterPlayerId: player.playerId,
      targetPlayerId: targetId,
      targetName,
      reason,
      worldName,
    });
    logger.info({ playerId: player.playerId, targetId, targetName, world: worldName, reason }, "player reported");
    player.sendTextBubble("Thank you for your report. Our moderators will look into it.");
  }

  /** Applies a punish action from the moderator dialog to an online or offline player. */
  public async applyPunish(moderator: Player, targetId: number, actionId: string, note?: string): Promise<void> {
    if (!moderator.isModerator) return;

    const action = PUNISH_ACTIONS.find((entry) => entry.id === actionId);
    const online = this.onlinePlayer(targetId);
    const record = online ? undefined : await PlayerDB.getById(targetId);
    if (!online && !record) {
      moderator.variants.sendOnConsoleMessage("That player could not be found.");
      return;
    }
    const targetName = online ? online.tankIDName : record!.name;

    if (actionId === "save_note" || !action) {
      if (note !== undefined) await this.saveNote(moderator, targetId, note.trim().slice(0, 500));
      return;
    }

    if (actionId === "fban" && !online) {
      moderator.variants.sendOnConsoleMessage("Fake auto ban used! Only works if they are online");
      return;
    }

    const update: PlayerRecordUpdate = {};
    if (action.kind === "mute" || action.kind === "unmute") {
      update.muted_until = action.durationMs === null ? (action.kind === "unmute" ? null : PERMANENT_EXPIRY) : new Date(Date.now() + action.durationMs).toISOString();
      if (online) {
        online.mutedUntil = update.muted_until;
        online.refreshModerationState();
      }
    } else if (action.kind === "ban" || action.kind === "unban") {
      update.banned_until = action.durationMs === null ? (action.kind === "unban" ? null : PERMANENT_EXPIRY) : new Date(Date.now() + action.durationMs).toISOString();
      if (online) {
        online.bannedUntil = update.banned_until;
        if (online.isBannedNow()) this.kickBanned(online, action);
      }
    }
    if (note !== undefined) update.moderation_note = note.trim().slice(0, 500) || null;

    await PlayerDB.updateById(targetId, update);

    const summary = this.describeAction(action);
    moderator.variants.sendOnConsoleMessage(`User ${action.kind === "unmute" || action.kind === "unban" ? "updated" : action.kind === "mute" ? "muted" : "banned"} (${targetName}#${targetId}): ${summary}`);
    logger.info({ moderator: moderator.playerId, targetId, targetName, action: actionId }, "punish action applied");
  }

  /** Mutes a player for an arbitrary duration in milliseconds (null = permanent). */
  public async muteForDuration(moderator: Player, target: ModerationTarget, durationMs: number | null): Promise<void> {
    const until = durationMs === null ? PERMANENT_EXPIRY : new Date(Date.now() + durationMs).toISOString();
    await PlayerDB.updateById(target.id, { muted_until: until });
    if (target.online) {
      target.online.mutedUntil = until;
      target.online.refreshModerationState();
    }
    const label = durationMs === null ? "permanent" : `${Math.round(durationMs / 60_000)} minutes`;
    moderator.variants.sendOnConsoleMessage(`User muted (${target.name}#${target.id}): ${label}`);
    logger.info({ moderator: moderator.playerId, targetId: target.id, targetName: target.name, durationMs }, "mute applied");
  }

  /** Warps a moderator to an online target's current world. */
  public async warpTo(moderator: Player, target: ModerationTarget): Promise<void> {
    if (!target.online?.world) {
      moderator.variants.sendOnConsoleMessage("That player is not in a world right now.");
      return;
    }
    const worldName = target.online.world.name;
    moderator.variants.sendOnConsoleMessage(`Warping to user id ${target.id}`);
    await moderator.enterWorld(worldName);
  }

  private async saveNote(moderator: Player, targetId: number, note: string): Promise<void> {
    await PlayerDB.updateById(targetId, { moderation_note: note || null });
    const online = this.onlinePlayer(targetId);
    if (online) online.moderationNote = note || null;
    moderator.variants.sendOnConsoleMessage("Account note saved.");
    logger.info({ moderator: moderator.playerId, targetId }, "moderation note saved");
  }

  private kickBanned(player: Player, action: PunishAction): void {
    const duration = action.durationMs === null ? "forever" : `${Math.round(action.durationMs / DAY_MS)} days`;
    player.variants.sendOnConsoleMessage(`You have been banned for ${duration}.`);
    player.leaveWorld(false);
    player.disconnectLater();
  }

  private describeAction(action: PunishAction): string {
    if (action.kind === "unmute" || action.kind === "unban" || action.durationMs === null) {
      return action.kind === "unmute" || action.kind === "unban" ? action.kind : "permanent";
    }
    return `${Math.round(action.durationMs / DAY_MS)} days`;
  }

  private fromRecord(record: PlayerRecord): ModerationTarget {
    return {
      id: record.id,
      name: record.name,
      displayName: record.display_name || record.name,
      online: this.onlinePlayer(record.id),
    };
  }
}

export const moderationManager = new ModerationManager();

/** Sends a moderator-channel message to every online moderator across servers. */
export function broadcastModChat(player: Player, rawMessage: string): void {
  const message = rawMessage.replace(/`.|`/g, "").trim();
  if (!message) return;
  const line = `CP:_PL:0_OID:_CT:[MOD]_ \`6<\`5${player.tankIDName}\`6> \`w${message}`;
  const packet = Variant.from("OnConsoleMessage", line).parse();
  let delivered = 0;
  for (const other of serverManager.players.values()) {
    if (!other.isModerator) continue;
    other.sendBuffer(packet);
    delivered++;
  }
  if (delivered === 0) player.variants.sendOnConsoleMessage("No moderators online.");
}
