import { DialogBuilder } from "../../utils/dialog-builder";
import { logger } from "../../utils/logger";
import { getItem } from "../item/item-utils";
import { Variant } from "../packets/variants";
import { MAX_LEVEL, Player } from "../player";
import { formatDuration } from "../player/play-mods";
import { PLAYER_ROLE_NAMES } from "../../constants";
import { ITEM_ID } from "../world/constants";
import { worldManager } from "../world/world-manager";
import { questDailyDialog, sendGoalsDialog } from "../quests";
import { tradeManager } from "../trade";
import { socialManager } from "../social";
import { playerReportDialog } from "../moderation";
import { achievementListDialog } from "../achievements";
import { notebookDialog } from "../notebook";
import { emojisDialog, titleEditDialog } from "../profile";
import { getSocialConfig } from "../../configs/server-config";
import { registerDialog } from "./dialog-handler";

/** Buttons of the wrench menu that open one of the client's RML pages. */
const RML_PAGES: Record<string, string> = {
  seed_diary_customization: "show_seed_diary_ui",
  open_worldlock_storage: "show_world_lock_storage",
};

function wrenchButton(dialog: DialogBuilder, name: string, image: string): DialogBuilder {
  return dialog.raw(`add_custom_button|${name}|image:interface/large/${image}.rttex;image_size:400,260;width:0.19;|\n`);
}

/** Private message compose dialog opened from another player's wrench menu. */
function wrenchMessageDialog(target: Player): string {
  return new DialogBuilder()
    .defaultColor()
    .raw(`add_label_with_icon|big|\`5Message to \`\`${target.displayName}\`\`|left|660|\n`)
    .raw("add_text_input|text|||80|left|\n")
    .embed("netID", target.netID)
    .raw("add_button|send|`5Send``|noflags|0|0|\n")
    .raw("add_button|back|Back|noflags|0|0|\n")
    .raw("end_dialog|wrench_message|||\n")
    .str();
}

/**
 * The wrench menu a player gets for their own avatar: level card, the
 * client's feature buttons and the account summary.
 */
export function selfProfileDialog(player: Player): string {
  const requiredXp = player.level >= MAX_LEVEL ? 0 : Player.requiredXpForLevel(player.level);
  const world = player.world;
  const tileX = Math.floor(player.state.x / 32);
  const tileY = Math.floor(player.state.y / 32);

  const dialog = new DialogBuilder()
    .embed("netID", player.netID)
    .raw("add_popup_name|WrenchMenu|\n")
    .defaultColor()
    .addPlayerInfo(player.formattedName, player.level, player.xp, requiredXp)
    .addSpacer("small")
    .addSpacer("small")
    .raw("set_custom_spacing|x:5;y:10|\n");

  wrenchButton(dialog, "open_personlize_profile", "gui_wrench_personalize_profile");
  wrenchButton(dialog, "set_online_status", "gui_wrench_online_status_1green");
  wrenchButton(dialog, "wardrobe_customization", "gui_wrench_wardrobe");
  wrenchButton(dialog, "notebook_edit", "gui_wrench_notebook");
  wrenchButton(dialog, "my_worlds", "gui_wrench_my_worlds");
  wrenchButton(dialog, "alist", "gui_wrench_achievements");
  wrenchButton(dialog, "emojis", "gui_wrench_growmojis");
  wrenchButton(dialog, "title_edit", "gui_wrench_title");
  wrenchButton(dialog, "trade_scan", "gui_wrench_trades");
  wrenchButton(dialog, "wrench_customization", "gui_wrench_customization");

  dialog.addCustomBreak().addSpacer("small").raw("set_custom_spacing|x:0;y:0|\n").addSpacer("small");

  // active play mods, like the real game's "Active effects" list
  const mods = player.playMods.list();
  if (mods.length > 0) {
    dialog.addTextBox("`wActive effects:``");
    for (const { def, secondsLeft } of mods) {
      const left = secondsLeft > 0 ? ` \`o(\`w${formatDuration(secondsLeft)} \`oleft)\`\`` : "";
      dialog.addLabelWithIcon(`\`w${def.name}\`\`${left}`, def.displayItem, "small");
    }
    dialog.addSpacer("small");
  }

  const since = player.createdAt.toISOString().slice(0, 10);
  dialog
    .addTextBox(`\`oYou have \`w${player.inventory.max}\`\` backpack slots.\`\``)
    .addTextBox(
      world
        ? `\`oCurrent world: \`w${world.name}\`\` (\`w${tileX}\`\`, \`w${tileY}\`\`) (\`w${world.players.length}\`\` ${world.players.length === 1 ? "person" : "people"})\`\``
        : "`oYou are not in a world.``",
    )
    .addSpacer("small")
    .addTextBox(`\`oGems: \`w${player.gems}\`\`  Role: \`w${PLAYER_ROLE_NAMES[player.role] ?? "Player"}\`\``)
    .addSpacer("small")
    .addButton("daily_quests", "`2Daily Quests``")
    .addButton("role_goals", "`2Goals``")
    .addTextBox(`\`oTime played: \`w${formatDuration(player.playtime)}\`\``)
    .addTextBox(`\`oPlaying since: \`w${since}\`\` (\`w${player.accountAgeDays}\`\` ${player.accountAgeDays === 1 ? "day" : "days"} ago)\`\``)
    .addSpacer("small")
    .addQuickExit()
    .endDialog("popup", "", "Continue");

  return dialog.str();
}

/**
 * The wrench menu for another player's avatar.
 */
export function otherProfileDialog(target: Player): string {
  return new DialogBuilder()
    .embed("netID", target.netID)
    .raw("add_popup_name|WrenchMenu|\n")
    .defaultColor()
    .addLabelWithIcon(`${target.formattedName} (\`2${target.level}\`\`)\`\``, ITEM_ID.FIST, "big")
    .addSpacer("small")
    .addButton("trade", "`wTrade``")
    .addButton("sendpm", "`wSend Message``")
    .addButton("friend_add", "`wAdd as friend``")
    .addButton("show_clothes", "`wView worn clothes``")
    .addButton("ignore_player", "`wIgnore Player``")
    .addButton("report_player", "`wReport Player``")
    .addSpacer("small")
    .addQuickExit()
    .endDialog("popup", "", "Continue")
    .str();
}

/** Worlds owned by a player among the loaded ones. */
function ownedWorldNames(player: Player): string[] {
  return worldManager.worlds.filter((world) => world.getOwnerPlayerId() === player.playerId).map((world) => world.name);
}

registerDialog("popup", (player, action) => {
  const button = action.get("buttonClicked");
  const targetNetId = action.getInt("netID", 0, -1);
  const target = player.world?.players.find((other) => other.netID === targetNetId);

  // Quick shortcuts are only present in the player's own wrench popup.
  if (["home_world", "daily_quests", "role_goals", "my_worlds"].includes(button) && targetNetId !== player.netID) return;
  switch (button) {
    case "daily_quests": {
      player.variants.sendOnDialogRequest(questDailyDialog(player));
      return;
    }
    case "role_goals": {
      sendGoalsDialog(player);
      return;
    }
    case "my_worlds": {
      const dialog = new DialogBuilder()
        .defaultColor()
        .addLabel("Locked Worlds", "big")
        .addSpacer("small")
        .addTextBox("Place a World Lock in a world to lock it. Break your World Lock to unlock a world.")
        .addSpacer("small");
      for (const name of ownedWorldNames(player)) dialog.addWorldLinkButton(name, name, name);
      dialog.addSpacer("small").addQuickExit().endDialog("worlds_list", "", "Back");
      player.variants.sendOnDialogRequest(dialog.str());
      return;
    }
    case "show_clothes": {
      if (!target) return;
      const dialog = new DialogBuilder().defaultColor().addLabelWithIcon(`${target.formattedName}'s clothes`, ITEM_ID.WRENCH, "big").addSpacer("small");
      const worn = Object.values(target.inventory.clothes).filter((id) => id > 0);
      if (worn.length === 0) dialog.addTextBox("`oNothing worn.``");
      for (const id of worn) dialog.addLabelWithIcon(`\`w${getItem(id)?.name ?? id}\`\``, id, "small");
      dialog.addSpacer("small").addQuickExit().endDialog("clothes_end", "", "Close");
      player.variants.sendOnDialogRequest(dialog.str());
      return;
    }
    case "trade": {
      if (target && target !== player) tradeManager.openWindow(player, target);
      return;
    }
    case "sendpm": {
      if (target && target !== player) player.variants.sendOnDialogRequest(wrenchMessageDialog(target));
      return;
    }
    case "friend_add": {
      if (!target || target === player) return;
      if (!getSocialConfig().enable_friends) {
        player.variants.sendOnConsoleMessage("`4Friend stuff is disabled on this server.``");
        return;
      }
      void socialManager.initiateFriendRequest(player, target);
      return;
    }
    case "ignore_player": {
      if (target && target !== player) void socialManager.ignorePlayer(player, target);
      return;
    }
    case "report_player":
      if (target && target !== player) player.variants.sendOnDialogRequest(playerReportDialog(target));
      return;
    case "alist":
      void player.achievements.ensureLoaded().then(() => {
        player.variants.sendOnDialogRequest(achievementListDialog(player));
      });
      return;
    case "notebook_edit":
      void player.notebook.ensureLoaded().then(() => {
        player.variants.sendOnDialogRequest(notebookDialog(player));
      });
      return;
    case "title_edit":
      player.variants.sendOnDialogRequest(titleEditDialog(player));
      return;
    case "emojis":
      player.variants.sendOnDialogRequest(emojisDialog(player));
      return;
    default: {
      const page = RML_PAGES[button];
      if (page) {
        player.variants.sendVariant(Variant.from("OnDialogRequestRML", page));
        return;
      }
      if (button) logger.debug({ button, player: player.tankIDName }, "unhandled wrench menu button");
    }
  }
});

registerDialog("wrench_message", async (player, action) => {
  const button = action.get("buttonClicked");
  const targetNetId = action.getInt("netID", 0, -1);
  const target = player.world?.players.find((other) => other.netID === targetNetId);
  if (!target) return;

  if (button === "back") {
    player.variants.sendOnDialogRequest(otherProfileDialog(target));
    return;
  }
  if (button !== "send") return;
  if (player.state.isMuted) {
    player.variants.sendOnConsoleMessage("`6>> `4Oops:`` You can't `$/msg`` people until the tape comes off your mouth.``");
    return;
  }

  const text = action.get("text").replace(/`./g, "").trim();
  if (!text) return;

  player.variants.sendOnConsoleMessage(`\`6/msg ${target.tankIDName} ${text}`);
  player.variants.sendOnConsoleMessage(await socialManager.sendPrivateMessage(player, target.tankIDName, text));
});

registerDialog("worlds_list", () => {});
registerDialog("clothes_end", () => {});
registerDialog("wrench_end", () => {});
