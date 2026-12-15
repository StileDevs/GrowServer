import { DialogBuilder } from "../../utils/dialog-builder";
import { PlayerDB } from "../../database/services/player-db";
import { getSocialConfig } from "../../configs/server-config";
import type { Player } from "../player";
import { registerDialog } from "../network/dialog-handler";
import { socialManager } from "./social-manager";
import { SOCIAL_SETTINGS } from "./social-types";

/** Username the official dialogs print; the display name is only for online rows. */
async function usernameFor(playerId: number): Promise<string> {
  const online = socialManager.onlinePlayer(playerId);
  if (online) return online.tankIDName;
  const record = await PlayerDB.getById(playerId);
  return record?.name ?? `#${playerId}`;
}

/** `ClientFriend::ShowFriendMenu`: online friends, ignores and the options row. */
export async function showFriendMenu(player: Player, showAll: boolean): Promise<void> {
  await socialManager.ensureLoaded(player);
  socialManager.setMenuShowAll(player, showAll);

  const friendIds = player.friends.ids();
  const ignoreIds = player.ignores.ids();
  const online = friendIds
    .map((id) => socialManager.onlinePlayer(id))
    .filter((friend): friend is Player => friend !== undefined);
  const names = await socialManager.usernamesFor([...friendIds, ...ignoreIds]);

  const dialog = new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw(`add_label_with_icon|big|${online.length} of ${friendIds.length} \`wFriends Online\`\`|left|1366|\n`)
    .raw("add_spacer|small|\n");

  for (const id of friendIds) {
    const friend = online.find((entry) => entry.playerId === id);
    if (!friend && !showAll) continue;
    dialog.raw(
      friend
        ? `add_button|${id}|\`2ONLINE: \`\`${friend.displayName}|0|0|\n`
        : `add_button|${id}|\`4OFFLINE: \`\`${names.get(id) ?? `#${id}`}|0|0|\n`,
    );
  }
  if (friendIds.length > 10) dialog.raw("add_button|close|`wClose``|noflags|0|0|\n");

  dialog.raw("add_spacer|small|\n");

  if (showAll) {
    if (ignoreIds.length === 0) {
      dialog.raw("add_textbox|`oYou aren't currently ignoring anyone.``|left|\n");
    } else {
      for (const id of ignoreIds) {
        dialog.raw(`add_button|${id}|\`4Stop ignoring ${names.get(id) ?? `#${id}`}\`\`|0|0|\n`);
      }
    }
  } else if (friendIds.length > 0 || ignoreIds.length > 0) {
    dialog.raw("add_button|friend_all|Show offline and ignored too|noflags|0|0|\n");
  }

  if (friendIds.length === 0) {
    dialog.raw(
      "add_textbox|`oYou currently have no friends.  That's just sad.  To make some, click a person's wrench icon, then choose `5Add as friend``.``|left|\n",
    );
  } else if (online.length === 0) {
    dialog.raw("add_textbox|`oNone of your friends are currently online.``|left|\n");
  }

  dialog.raw("add_spacer|small|\n");
  dialog.raw("add_button|friends_options|Friend Options|noflags|0|0|\n");
  dialog.raw("add_button||Close|noflags|0|0|\n");
  dialog.raw("end_dialog|friends|||\n");

  player.variants.sendOnDialogRequest(dialog.str());
}

/** `ClientFriend::ShowEditFriend`: online state, warp and message entry points. */
export async function showEditFriend(player: Player, friendPlayerId: number): Promise<void> {
  await socialManager.ensureLoaded(player);
  const online = socialManager.onlinePlayer(friendPlayerId);
  const username = await usernameFor(friendPlayerId);

  const dialog = new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw(`add_label_with_icon|big|\`w${username} (\`${online ? "2online" : "4offline"}\`\`)\`\`|left|1366|\n`)
    .raw("add_spacer|small|\n")
    .embed("friendID", friendPlayerId);

  if (!online) {
    dialog.raw(`add_textbox|\`o${username} is \`4offline\`\`.|left|\n`);
  } else if (player.isModerator && !player.isDeveloper) {
    dialog.raw(`add_textbox|\`o${username} is \`2online\`\` now, but has not made his/her location public to friends.|left|\n`);
  } else if (online.isModerator && online.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION) && !player.isDeveloper) {
    dialog.raw(`add_textbox|\`o${username} is \`2online\`\` now, but is undercover.|left|\n`);
  } else if (!socialManager.canSeeLocation(player, online)) {
    dialog.raw(`add_textbox|\`o${username} is \`2online\`\` now, but has not made his/her location public to friends.|left|\n`);
  } else {
    const world = online.world?.name ?? "";
    dialog.raw(`add_textbox|\`o${username} is \`2online\`\` now in the world \`5${world}\`\`.|left|\n`);
    if (getSocialConfig().warp_to_friend && world) {
      dialog.raw("add_spacer|small|\n");
      dialog.raw(`add_button|goto|Warp to \`5${world}\`\`|noflags|0|0|\n`);
    }
    dialog.raw("add_button|msg|`5Send message``|noflags|0|0|\n");
  }

  dialog.raw("add_spacer|small|\n");
  dialog.raw("add_button|remove|Remove as friend|noflags|0|0|\n");
  dialog.raw("add_button|back|Back|noflags|0|0|\n");
  dialog.raw("end_dialog|friends_edit|||\n");

  player.variants.sendOnDialogRequest(dialog.str());
}

/** `ClientFriend::ShowRemoveFriend`: confirm a friend removal or an ignore removal. */
export async function showRemoveFriend(player: Player, friendPlayerId: number): Promise<void> {
  await socialManager.ensureLoaded(player);
  const isIgnore = player.ignores.has(friendPlayerId);
  const username = await usernameFor(friendPlayerId);

  const dialog = new DialogBuilder().defaultColor();
  if (isIgnore) {
    dialog
      .raw("add_label_with_icon|big|`4Remove ignore``|left|1366|\n")
      .raw("add_spacer|small|\n")
      .raw(`add_textbox|\`oAre you sure you wish to stop ignoring ${username}?|left|\n`)
      .raw("add_spacer|small|\n")
      .raw("add_button|remove|`4Remove ignore``|noflags|0|0|\n");
  } else {
    dialog
      .raw("add_label_with_icon|big|`4Remove Friend``|left|1366|\n")
      .raw("add_spacer|small|\n")
      .raw(`add_textbox|\`oAre you sure you wish to \`4remove\`\` ${username} as a friend?|left|\n`)
      .raw("add_spacer|small|\n")
      .raw("add_button|remove|`4Remove Friend``|noflags|0|0|\n");
  }

  dialog.embed("friendID", friendPlayerId);
  dialog.raw("add_button|back|Back|noflags|0|0|\n");
  dialog.raw("end_dialog|friends_remove|||\n");

  player.variants.sendOnDialogRequest(dialog.str());
}

/**
 * `ClientFriend::ShowFriendRemoved`: performs the removal and opens the
 * acknowledgement dialog.
 */
export async function showFriendRemoved(player: Player, friendPlayerId: number): Promise<void> {
  await socialManager.ensureLoaded(player);
  const isIgnore = player.ignores.has(friendPlayerId);
  const username = await usernameFor(friendPlayerId);

  if (isIgnore) await socialManager.removeIgnore(player, friendPlayerId);
  else await socialManager.removeFriend(player, friendPlayerId);

  const dialog = new DialogBuilder().defaultColor();
  if (isIgnore) {
    dialog
      .raw("add_label_with_icon|big|`4Ignore removed``|left|1366|\n")
      .raw("add_spacer|small|\n")
      .raw(`add_textbox|\`oOk, you will now be able to see chat from ${username}.|left|\n`);
  } else {
    dialog
      .raw("add_label_with_icon|big|`4Friend removed``|left|1366|\n")
      .raw("add_spacer|small|\n")
      .raw(`add_textbox|\`oOk, you are no longer friends with ${username}.|left|\n`);
  }

  dialog.raw("add_spacer|small|\n");
  dialog.raw("add_button|back|OK|noflags|0|0|\n");
  dialog.raw("end_dialog|friends_remove_finish|||\n");

  player.variants.sendOnDialogRequest(dialog.str());
}

/** `ClientFriend::ShowMessageFriend`: the private message compose dialog. */
export async function showMessageFriend(player: Player, friendPlayerId: number): Promise<void> {
  const online = socialManager.onlinePlayer(friendPlayerId);

  const dialog = new DialogBuilder().defaultColor();
  if (!online) {
    dialog
      .raw("add_label_with_icon|big|Oops|left|1366|\n")
      .raw("add_textbox|`oThat user has logged off.``|left|\n")
      .raw("end_dialog|friends|OK||\n");
  } else if (online.isModerator && online.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION) && !player.isDeveloper) {
    dialog
      .raw("add_label_with_icon|big|`5Sorry, that mod is undercover right now, you can't send a message.|left|660|\n")
      .embed("friendID", friendPlayerId)
      .raw("add_button|back|Back|noflags|0|0|\n")
      .raw("end_dialog|friends_message|||\n");
  } else {
    dialog
      .raw(`add_label_with_icon|big|\`5Message to \`\`${online.displayName}\`\`|left|660|\n`)
      .raw("add_text_input|text|||80|left|\n")
      .embed("friendID", friendPlayerId)
      .raw("add_button|send|`5Send``|noflags|0|0|\n")
      .raw("add_button|back|Back|noflags|0|0|\n")
      .raw("end_dialog|friends_message|||\n");
  }

  player.variants.sendOnDialogRequest(dialog.str());
}

/** `ClientFriend::ShowFriendOptions`: the two persisted notification toggles. */
export function showFriendOptions(player: Player): void {
  const hideLocation = player.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION);
  const hideNotifications = player.getSettingsBit(SOCIAL_SETTINGS.HIDE_FRIEND_NOTIFICATIONS);

  const dialog = new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw("add_label_with_icon|big|`wFriend Options``|left|1366|\n")
    .raw("add_spacer|small|\n")
    .raw(`add_checkbox|checkbox_public|Show location to friends|${hideLocation ? "1" : "0"}|\n`)
    .raw(`add_checkbox|checkbox_notifications|Show friend notifications|${hideNotifications ? "1" : "0"}|\n`)
    .raw("add_spacer|small|\n")
    .raw("add_button|back|OK|noflags|0|0|\n")
    .raw("end_dialog|friends_options|||\n");

  player.variants.sendOnDialogRequest(dialog.str());
}

registerDialog("friends", async (player, action) => {
  if (!player.world) return;
  const button = action.get("buttonClicked");
  if (!button) return;

  if (button === "friend_all") return showFriendMenu(player, true);
  if (button === "friends_options") return showFriendOptions(player);
  if (button === "close") return;

  const friendPlayerId = Number.parseInt(button, 10);
  if (Number.isNaN(friendPlayerId)) return;
  if (player.ignores.has(friendPlayerId)) return showRemoveFriend(player, friendPlayerId);
  return showEditFriend(player, friendPlayerId);
});

registerDialog("friends_edit", async (player, action) => {
  const button = action.get("buttonClicked");
  const friendPlayerId = action.getInt("friendID", 0, 0);

  switch (button) {
    case "remove":
      return showRemoveFriend(player, friendPlayerId);
    case "goto":
      return socialManager.warpToFriend(player, friendPlayerId);
    case "msg":
      return showMessageFriend(player, friendPlayerId);
    case "back":
      return showFriendMenu(player, socialManager.getMenuShowAll(player));
    default:
      return;
  }
});

registerDialog("friends_remove", async (player, action) => {
  const button = action.get("buttonClicked");
  const friendPlayerId = action.getInt("friendID", 0, 0);

  if (button === "remove") return showFriendRemoved(player, friendPlayerId);
  if (button === "back") {
    if (player.ignores.has(friendPlayerId)) return showFriendMenu(player, true);
    return showEditFriend(player, friendPlayerId);
  }
});

registerDialog("friends_remove_finish", async (player) => {
  return showFriendMenu(player, socialManager.getMenuShowAll(player));
});

registerDialog("friends_message", async (player, action) => {
  const button = action.get("buttonClicked");
  const friendPlayerId = action.getInt("friendID", 0, 0);

  if (button === "back" || button === "msg") return showEditFriend(player, friendPlayerId);
  if (button !== "send") return;

  const target = socialManager.onlinePlayer(friendPlayerId);
  if (!target) {
    player.sendTextBubble("`4[``5Uh oh, that user has logged off!`4]``");
    return showMessageFriend(player, friendPlayerId);
  }
  if (player.state.isMuted) {
    player.variants.sendOnConsoleMessage(
      "`6>> `4Oops:`` You can't `$/msg`` people until the tape comes off your mouth.``",
    );
    return;
  }
  if (target.isModerator && target.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION) && !player.isDeveloper) {
    player.variants.sendOnConsoleMessage("`6>> `4That player.. has changed.  Unrecognizable, you might say.``");
    return;
  }

  const text = action.get("text").replace(/`./g, "").trim();
  if (!text) return showEditFriend(player, friendPlayerId);

  player.variants.sendOnConsoleMessage(`\`6/msg ${target.tankIDName} ${text}`);
  player.variants.sendOnConsoleMessage(await socialManager.sendPrivateMessage(player, target.tankIDName, text));
});

registerDialog("friends_options", async (player, action) => {
  const showLocation = action.getInt("checkbox_public", 0, 0);
  const notifications = action.getInt("checkbox_notifications", 0, 0);

  player.setSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION, showLocation === 0);
  player.setSettingsBit(SOCIAL_SETTINGS.HIDE_FRIEND_NOTIFICATIONS, notifications === 0);
  return showFriendMenu(player, socialManager.getMenuShowAll(player));
});
