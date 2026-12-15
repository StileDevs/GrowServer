import { PLAYER_ROLE } from "../../constants";
import { registerCommand } from "../commands/registry";
import { moderationManager } from "./moderation-manager";
import { punishDialog, reportedWorldsDialog, worldReportDialog } from "./moderation-dialogs";
import { broadcastModChat } from "./moderation-manager";

registerCommand({
  name: "report",
  description: "Report the current world as a scam.",
  usage: "/report",
  cooldown: 1,
  execute(player) {
    if (!player.world) return;
    player.variants.sendOnDialogRequest(worldReportDialog(player));
  },
});

registerCommand({
  name: "unreport",
  description: "Remove your report (or all reports as a moderator) for this world.",
  usage: "/unreport",
  cooldown: 1,
  hideEcho: true,
  async execute(player) {
    await moderationManager.unreportWorld(player);
  },
});

registerCommand({
  name: "reports",
  description: "Open the moderator inbox of reported worlds.",
  usage: "/reports",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 1,
  execute(player) {
    void reportedWorldsDialog().then((dialog) => player.variants.sendOnDialogRequest(dialog));
  },
});

registerCommand({
  name: "punish",
  description: "Open the punish dialog for an online or offline player.",
  usage: "/punish <partial name or ID>",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 1,
  async execute(player, args) {
    const query = args.join(" ").trim();
    if (!query) return player.variants.sendOnConsoleMessage("Usage: /punish <partial name or ID> to bring up dialog with notes and alt info");
    const target = await moderationManager.resolveTarget(query);
    if (!target) return player.variants.sendOnConsoleMessage("That player could not be found.");
    const dialog = await punishDialog(target.id);
    if (dialog) player.variants.sendOnDialogRequest(dialog);
  },
});

registerCommand({
  name: "playerreport",
  description: "Report an online player.",
  usage: "/playerreport <name> <reason>",
  cooldown: 1,
  hideEcho: true,
  async execute(player, args) {
    const name = args[0];
    if (!name) return player.variants.sendOnConsoleMessage("Usage: /playerreport <name> <reason>");
    const target = await moderationManager.resolveTarget(name);
    if (!target?.online) return player.variants.sendOnConsoleMessage("That person is not online right now.");
    await moderationManager.reportPlayer(player, target.id, target.name, args.slice(1).join(" "));
  },
});

registerCommand({
  name: "pmute",
  description: "Permanently mute an online or offline player.",
  usage: "/pmute <name>",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 1,
  async execute(player, args) {
    const target = await moderationManager.resolveTarget(args.join(" ").trim());
    if (!target) return player.variants.sendOnConsoleMessage("That player could not be found.");
    await moderationManager.applyPunish(player, target.id, "mute_perm");
  },
});

registerCommand({
  name: "mute",
  description: "Mute an online or offline player for a duration (default 1 day).",
  usage: "/mute <name> [duration: 1d|7d|1h|30m|perm]",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 1,
  async execute(player, args) {
    const query = args[0] ?? "";
    if (!query) return player.variants.sendOnConsoleMessage("Usage: /mute <name> [1d|7d|1h|30m|perm]");
    const target = await moderationManager.resolveTarget(query);
    if (!target) return player.variants.sendOnConsoleMessage("That player could not be found.");
    const rawDuration = (args[1] ?? "1d").toLowerCase();
    if (rawDuration === "perm" || rawDuration === "permanent") {
      await moderationManager.muteForDuration(player, target, null);
      return;
    }
    const match = /^(\d+)([mhd])$/.exec(rawDuration);
    if (!match) return player.variants.sendOnConsoleMessage("Invalid duration. Use minutes/hours/days like 30m, 2h, 7d, or perm.");
    const value = Number.parseInt(match[1] ?? "0", 10);
    const unitMs = match[2] === "m" ? 60_000 : match[2] === "h" ? 3_600_000 : 86_400_000;
    await moderationManager.muteForDuration(player, target, value * unitMs);
  },
});

registerCommand({
  name: "modchat",
  aliases: ["mc"],
  description: "Send a message to the moderator channel.",
  usage: "/modchat <message>",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 0,
  hideEcho: true,
  execute(player, args) {
    const message = args.join(" ").trim();
    if (!message) return player.variants.sendOnConsoleMessage("Usage: /modchat <message>");
    broadcastModChat(player, message);
  },
});

registerCommand({
  name: "unmute",
  description: "Remove a player's mute.",
  usage: "/unmute <name>",
  role: PLAYER_ROLE.MODERATOR,
  cooldown: 1,
  async execute(player, args) {
    const target = await moderationManager.resolveTarget(args.join(" ").trim());
    if (!target) return player.variants.sendOnConsoleMessage("That player could not be found.");
    await moderationManager.applyPunish(player, target.id, "unmute");
  },
});
