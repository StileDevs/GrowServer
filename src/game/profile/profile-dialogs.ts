import { PLAYER_ROLE } from "../../constants";
import { AccountDB } from "../../database/services/account-db";
import { PlayerDB } from "../../database/services/player-db";
import { DialogBuilder } from "../../utils/dialog-builder";
import { logger } from "../../utils/logger";
import { PLAYER_ROLE_NAMES } from "../../constants";
import { registerDialog } from "../network/dialog-handler";
import type { Player } from "../player";

export const PROFILE_TITLES: ReadonlyArray<{ id: string; label: string }> = [
  { id: "none", label: "No title" },
  { id: "builder", label: "Builder" },
  { id: "farmer", label: "Farmer" },
  { id: "trader", label: "Trader" },
  { id: "chef", label: "Chef" },
  { id: "angler", label: "Angler" },
  { id: "surgeon", label: "Surgeon" },
  { id: "achiever", label: "Achiever" },
  { id: "legend", label: "Legend" },
];

export const GROWMOJIS: ReadonlyArray<{ key: string; label: string }> = [
  { key: "smile", label: "Smile" },
  { key: "laugh", label: "Laugh" },
  { key: "love", label: "Love" },
  { key: "wink", label: "Wink" },
  { key: "cry", label: "Cry" },
  { key: "angry", label: "Angry" },
  { key: "cool", label: "Cool" },
  { key: "shrug", label: "Shrug" },
  { key: "party", label: "Party" },
  { key: "sleep", label: "Sleep" },
];

const GROWID_PATTERN = /^[a-zA-Z0-9]{3,18}$/;
const BIRTH_CERTIFICATE_ID = 1280;

/** Opens the title selection dialog. */
export function titleEditDialog(player: Player): string {
  const dialog = new DialogBuilder()
    .defaultColor()
    .addLabelWithIcon("`wChoose your title``", 982, "big")
    .addSmallText("Pick a title to display on your profile. Only one title can be active at a time.")
    .addSpacer("small");

  for (const entry of PROFILE_TITLES) {
    const button = entry.id === "none" ? "title_none" : `title_${entry.id}`;
    const marker = (player.title ?? "none") === entry.id ? "`2" : "`w";
    dialog.raw(`add_button|${button}|${marker}${entry.label}\`\`|noflags|0|0|\n`);
  }

  dialog.addSpacer("small").addQuickExit().endDialog("title_edit", "", "Close");
  return dialog.str();
}

/** Opens the Growmoji selection dialog. */
export function emojisDialog(player: Player): string {
  const unlocked = new Set(player.growmojis);
  const dialog = new DialogBuilder()
    .defaultColor()
    .addLabelWithIcon("`wGrowmojis``", 982, "big")
    .addSmallText("Select an emoji to send to everyone in your world.")
    .addSpacer("small");

  for (const emoji of GROWMOJIS) {
    const owned = unlocked.has(emoji.key) || player.isDeveloper;
    dialog.raw(`add_button|emoji_${emoji.key}|${owned ? "`w" : "`8"}${emoji.label}${owned ? "\`\`" : " (locked)\`\`"}|noflags|0|0|\n`);
  }

  dialog.addSpacer("small").addQuickExit().endDialog("emojis", "", "Close");
  return dialog.str();
}

/** Applies a title and persists it. */
export async function setTitle(player: Player, titleId: string): Promise<void> {
  const entry = PROFILE_TITLES.find((candidate) => candidate.id === titleId);
  if (!entry) return;
  player.title = entry.id === "none" ? null : entry.label;
  await PlayerDB.updateById(player.playerId, { title: player.title });
  player.world?.broadcastVariant(
    (await import("../packets/variants")).Variant.from({ netID: player.netID }, "OnNameChanged", player.formattedName),
  );
  player.variants.sendOnConsoleMessage(entry.id === "none" ? "Title cleared." : `Title set to ${entry.label}.`);
}

/** Unlocks and persists a Growmoji key. */
export async function unlockGrowmoji(player: Player, key: string): Promise<void> {
  if (player.growmojis.includes(key)) return;
  player.growmojis.push(key);
  await PlayerDB.updateById(player.playerId, { growmojis: JSON.stringify(player.growmojis) });
}

/** Returns a Growmoji label by key. */
export function growmojiLabel(key: string): string | undefined {
  return GROWMOJIS.find((entry) => entry.key === key)?.label;
}

registerDialog("title_edit", async (player, action) => {
  const button = action.get("buttonClicked");
  if (!button.startsWith("title_")) return;
  const titleId = button.slice("title_".length);
  await setTitle(player, titleId);
});

registerDialog("emojis", async (player, action) => {
  const button = action.get("buttonClicked");
  if (!button.startsWith("emoji_")) return;
  const key = button.slice("emoji_".length);
  const label = growmojiLabel(key);
  if (!label) return;
  if (!player.growmojis.includes(key) && !player.isDeveloper) {
    player.variants.sendOnConsoleMessage("`4That Growmoji is still locked.``");
    return;
  }
  const world = player.world;
  if (!world) return;
  const line = `${player.formattedName} \`5sends a Growmoji: \`w${label}\`\``;
  for (const other of world.players) {
    other.variants.sendOnConsoleMessage(line);
    other.variants.sendOnTalkBubble(player.netID, `\`w${label}\`\``, false);
  }
});

/** Builds the GrowID name change dialog matching the binary's `name_change` form. */
export function nameChangeDialog(player: Player): string {
  return new DialogBuilder()
    .defaultColor()
    .raw("add_label_with_icon|big|`wChange your GrowID``|left|1280|\n")
    .raw("add_smalltext|This will change your GrowID `4permanently``.  You can't change it again for 30 days.<CR>Your `wBirth Certificate`` will be consumed if you click `5Change It``.<CR>Choose an appropriate name or `6we will change it for you!``|left|\n")
    .raw("add_textbox|Enter your new name:|left|\n")
    .raw("add_text_input|name_box|||32|\n")
    .raw("add_spacer|small|\n")
    .raw("end_dialog|name_change|Cancel|Change it!|\n")
    .str();
}

/** Validates and applies a GrowID name change. */
export async function applyNameChange(player: Player, rawName: string): Promise<boolean> {
  const newName = rawName.trim();
  if (newName.includes(" ")) {
    player.sendTextBubble("`4Oops!``  Your `$GrowID`` name can't have spaces in it.", true);
    return false;
  }
  if (newName.includes("`")) {
    player.sendTextBubble("`4Oops!`` You can't use color codes in your `$GrowID``.", true);
    return false;
  }
  if (!/^[a-zA-Z0-9]+$/.test(newName)) {
    player.sendTextBubble("`4Oops!`` You can only use letters and numbers in your GrowID.", true);
    return false;
  }
  if (!GROWID_PATTERN.test(newName)) {
    player.sendTextBubble("`4Oops!``  Your `wGrowID`` must be between `$3`` and `$12`` characters long.", true);
    return false;
  }
  if (newName.toLowerCase() === player.tankIDName.toLowerCase()) {
    player.sendTextBubble("That's already your name!", true);
    return false;
  }
  if ((await PlayerDB.exists(newName)) || (await PlayerDB.getByDisplayName(newName))) {
    player.sendTextBubble("`4That GrowID is already taken.``", true);
    return false;
  }
  if (!player.inventory.hasItem(BIRTH_CERTIFICATE_ID)) {
    player.sendTextBubble("You need a `wBirth Certificate`` to change your GrowID.", true);
    return false;
  }
  if (player.removeItemInven(BIRTH_CERTIFICATE_ID, 1) <= 0) return false;

  try {
    await player.saveToDatabase();
    await PlayerDB.updateById(player.playerId, { name: newName, display_name: newName });
    await AccountDB.updateAccountId(player.playerId, newName);
  } catch (err) {
    logger.error({ err, playerId: player.playerId }, "failed to change growid");
    player.addItemInven(BIRTH_CERTIFICATE_ID, 1);
    player.sendTextBubble("`4Something went wrong, your name was not changed.``", true);
    return false;
  }

  logger.info({ playerId: player.playerId, from: player.tankIDName, to: newName }, "player changed growid");
  player.tankIDName = newName;
  player.displayName = newName;
  player.variants.sendSetHasGrowID(true, newName, player.auth.metadata.tankIDPass || player.auth.transferSession?.sessionToken || "");
  player.variants.sendOnConsoleMessage(`\`2Your GrowID is now \`w${newName}\`2. Please log in again.\`\``);
  player.leaveWorld(false);
  player.disconnectLater();
  return true;
}

export function profileRoleLabel(role: PLAYER_ROLE): string {
  return PLAYER_ROLE_NAMES[role] ?? "Player";
}

registerDialog("name_change", async (player, action) => {
  if (action.get("buttonClicked") === "Cancel") return;
  await applyNameChange(player, action.get("name_box"));
});
