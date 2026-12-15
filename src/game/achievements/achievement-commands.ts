import { PLAYER_ROLE } from "../../constants";
import { PlayerDB } from "../../database/services/player-db";
import { AchievementDB } from "../../database/services/achievement-db";
import { registerCommand } from "../commands/registry";
import { serverManager } from "../server/server-manager";
import { achievementManager } from "./achievement-manager";

registerCommand({
  name: "setachieve",
  description: "Set or unlock an achievement for a player.",
  usage: "/setachieve <name/id> <achieveID> <value> (use -2 to unlock)",
  role: PLAYER_ROLE.DEVELOPER,
  cooldown: 1,
  async execute(player, args) {
    const [targetQuery, rawId, rawValue] = args;
    if (!targetQuery || rawId === undefined || rawValue === undefined) {
      return player.variants.sendOnConsoleMessage("Usage: /setachieve <name/id> <achieveID> <value> (can use -2 for got it)");
    }

    const clean = targetQuery.replace(/^[@/]/, "").trim();
    const online = serverManager.players.find(
      (other) =>
        String(other.playerId) === clean ||
        other.tankIDName.toLowerCase() === clean.toLowerCase() ||
        other.displayName.toLowerCase() === clean.toLowerCase(),
    );
    const record = online
      ? undefined
      : /^\d+$/.test(clean)
        ? await PlayerDB.getById(Number.parseInt(clean, 10))
        : ((await PlayerDB.getByName(clean)) ?? (await PlayerDB.getByDisplayName(clean)));
    const targetId = online?.playerId ?? record?.id;
    const targetName = online?.tankIDName ?? record?.name;

    if (targetId === undefined || !targetName) {
      return player.variants.sendOnConsoleMessage("Invalid player");
    }

    const idNumber = /^-?\d+$/.test(rawId) ? Number.parseInt(rawId, 10) : Number.NaN;
    const def = achievementManager.byId(idNumber) ?? achievementManager.byKey(rawId);
    if (!def) return player.variants.sendOnConsoleMessage("Invalid achievement");

    const value = Number.parseInt(rawValue, 10);
    if (Number.isNaN(value)) return player.variants.sendOnConsoleMessage("Invalid value");

    if (online) {
      await achievementManager.setAchievement(online, def, value);
    } else {
      const unlocked = value === -2 || value >= def.target;
      const progress = unlocked ? def.target : Math.max(0, Math.min(def.target - 1, value));
      await AchievementDB.save(targetId, def.key, progress, unlocked);
    }

    player.variants.sendOnConsoleMessage(`Achievement ${def.id} (${def.name}) for ${targetName} set to ${value === -2 ? "unlocked" : value}.`);
  },
});
