import { DialogBuilder } from "../../utils/dialog-builder";
import type { Player } from "../player";
import { ITEM_ID } from "../world/constants";
import { registerDialog } from "../network/dialog-handler";
import { moderationManager } from "./moderation-manager";
import { PUNISH_ACTIONS } from "./moderation-types";

/** `ClientDialog::OnRequestReportDialog`: reasons for reporting the current world. */
export function worldReportDialog(player: Player): string {
  return new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw(`add_label_with_icon|big|\`wReport this world as a scam\`\`|left|${ITEM_ID.WRENCH}|\n`)
    .raw("add_textbox|If this world is being used to scam or bully players, you can click `3Report`` to flag it for moderators to check.|left|\n")
    .raw("add_smalltext|- This feature is for reporting the `2world``, not the players. If the world is fine, but people are being inappropriate, send a /msg to a mod instead.|left|\n")
    .raw("add_smalltext|- We record who uses this feature. You will be banned if you file false reports.|left|\n")
    .raw("add_smalltext|- Reporting multiple times doesn't do anything - just report once, and the world will be on our list to check.|left|\n")
    .raw("add_smalltext|- There is no way to un-report, so don't report unless you are sure the world is bad!|left|\n")
    .raw("add_smalltext|- Provide a short 32 character description of why you are reporting the world below.|left|\n")
    .raw("add_text_input|report_reason|Reason:||32|left|\n")
    .raw("add_textbox|`1If you are sure you want to report this world as a scam, click Report below!``|left|\n")
    .raw("end_dialog|worldreport|Cancel|Report|\n")
    .str();
}

/** Report dialog opened from another player's wrench menu. */
export function playerReportDialog(target: Player): string {
  return new DialogBuilder()
    .defaultColor()
    .raw(`add_label_with_icon|big|\`wReport ${target.displayName}\`\`|left|${ITEM_ID.WRENCH}|\n`)
    .raw("add_textbox|If this player is being inappropriate or breaking the rules, describe the problem below and click `3Report``.|left|\n")
    .raw("add_smalltext|- Provide a short 32 character description of why you are reporting this player.|left|\n")
    .raw("add_text_input|report_reason|Reason:||32|left|\n")
    .embed("netID", target.netID)
    .embed("targetPlayerID", target.playerId)
    .raw("end_dialog|playerreport|Cancel|Report|\n")
    .str();
}

/** `WorldRatingManager::MakeWorldReportButtons`: moderator inbox of reported worlds. */
export async function reportedWorldsDialog(): Promise<string> {
  const dialog = new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw(`add_label_with_icon|big|\`wReported Worlds\`\`|left|${ITEM_ID.WRENCH}|\n`)
    .raw(
      "add_smalltext|These are the worlds with the most scam reports submitted. Tap to visit. Whether you find a problem with the world or not, remember to type /unreport when you're in the world to remove it from this list!|left|\n",
    );

  const summaries = await moderationManager.listReportedWorlds();
  if (summaries.length === 0) {
    dialog.raw("add_textbox|There are no reported worlds right now.|left|\n");
  }
  for (const summary of summaries) {
    dialog.raw(`add_url_button||${summary.name} (${summary.count} rpts)|NOFLAGS|OPENWORLD|${summary.name}|0|0|\n`);
  }
  dialog.raw("end_dialog|worldreports|Exit||\n");
  return dialog.str();
}

/** `ClientDialog::OnPunishDialog`: account notes and the punish action list. */
export async function punishDialog(targetId: number): Promise<string | undefined> {
  const target = await moderationManager.resolveTarget(String(targetId));
  if (!target) return undefined;

  const dialog = new DialogBuilder()
    .raw("set_default_color|`o\n")
    .raw(`add_label|small|\`wEditing ${target.displayName} (#${target.id})\`\`|left|\n`)
    .raw("add_label|small|Account notes:|left|\n")
    .raw(`add_label|small|${target.online?.moderationNote ?? "No user notes yet."}|left|\n`)
    .raw("add_spacer|small|\n")
    .raw("add_text_input|note|Note:||200|left|\n");

  const worldName = target.online?.world?.name;
  if (worldName) {
    dialog.raw(`add_button|warp|Warp To User (in \`5${worldName}\`\`)|noflags|0|0|\n`);
  }

  for (const action of PUNISH_ACTIONS) {
    dialog.raw(`add_button|${action.id}|${action.label}|noflags|0|0|\n`);
  }
  dialog
    .raw("add_spacer|small|\n")
    .raw("add_button|save_note|Save note|noflags|0|0|\n")
    .raw(`embed_data|userID|${target.id}\n`)
    .raw("end_dialog|punish|Continue|\n");

  return dialog.str();
}

registerDialog("worldreport", async (player, action) => {
  const button = action.get("buttonClicked");
  if (!button || button === "Cancel") return;
  await moderationManager.reportWorld(player, action.get("report_reason"));
});

registerDialog("playerreport", async (player, action) => {
  const button = action.get("buttonClicked");
  if (!button || button === "Cancel") return;
  const targetId = action.getInt("targetPlayerID", 0, 0);
  const targetNetId = action.getInt("netID", 0, -1);
  const target = player.world?.players.find((other) => other.netID === targetNetId);
  const resolvedId = target?.playerId ?? targetId;
  const resolvedName = target?.tankIDName ?? "";
  if (resolvedId <= 0) return;
  await moderationManager.reportPlayer(player, resolvedId, resolvedName, action.get("report_reason"));
});

registerDialog("worldreports", async (player) => {
  // every entry is a client-side OPENWORLD url button; this registers the dialog
  // so the Exit button does not log as an unhandled return
  if (!player.isModerator) return;
});

registerDialog("punish", async (player, action) => {
  if (!player.isModerator) return;
  const button = action.get("buttonClicked");
  if (!button || button === "Continue") return;

  const userId = action.getInt("userID", 0, 0);
  const note = action.get("note").replace(/[\r\n|]+/g, " ").trim();

  if (button === "warp") {
    const target = await moderationManager.resolveTarget(String(userId));
    if (target) await moderationManager.warpTo(player, target);
    return;
  }

  await moderationManager.applyPunish(player, userId, button, note);
});
