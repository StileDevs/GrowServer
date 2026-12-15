import { getSocialConfig } from "../../configs/server-config";
import { registerCommand } from "../commands/registry";
import { socialManager } from "./social-manager";
import { showFriendMenu } from "./social-dialogs";

const MSG_USAGE =
  "Usage: /msg <`$full or first part of a name``> <`$your message``> - This will send a private message to someone anywhere in the universe.  If you don't include a message, you can just see if he/she is online or not.";
const REPLY_USAGE =
  "Usage: /r <`$your message``> - This will send a private message to the last person who sent you a message. Use /msg to talk to somebody new!";
const FRIENDCAST_USAGE =
  "`6>> Friendcast! Use /fc <message> to send messages to everyone who's online in your friends list. (they must have `5Show Friend Notifications`` checked to see them!)``";
const MUTED_REPLY = "`6>> `4Oops:`` You'll have to wait until the tape comes off your mouth.``";

registerCommand({
  name: "msg",
  description: "Send a private message to an online player.",
  usage: "/msg <name> <message>",
  cooldown: 0,
  hideEcho: true,
  async execute(player, args) {
    const targetName = args[0];
    if (!targetName) return player.variants.sendOnConsoleMessage(`\`6>> ${MSG_USAGE}`);

    const message = args.slice(1).join(" ").replace(/`./g, "").trim();
    if (!message) {
      const target = socialManager.findOnlineByName(targetName);
      if (!target) {
        return player.variants.sendOnConsoleMessage(
          `\`6>> No one online who has a name starting with \`$${targetName.replace(/^[@/]/, "")}\`\``,
        );
      }
      return player.variants.sendOnConsoleMessage(`\`6>> ${target.displayName} is online now.\`\``);
    }

    if (player.state.isMuted) {
      return player.variants.sendOnConsoleMessage(
        "`6>> `4Oops:`` You can't `$/msg`` people until the tape comes off your mouth.``",
      );
    }

    player.variants.sendOnConsoleMessage(await socialManager.sendPrivateMessage(player, targetName, message));
  },
});

registerCommand({
  name: "r",
  description: "Reply to the last player who sent you a private message.",
  usage: "/r <message>",
  cooldown: 0,
  hideEcho: true,
  async execute(player, args) {
    if (!socialManager.hasReplyTarget(player)) {
      return player.variants.sendOnConsoleMessage(`\`6>> ${REPLY_USAGE}`);
    }

    const message = args.join(" ").replace(/`./g, "").trim();
    if (!message) return player.variants.sendOnConsoleMessage(`\`6>> ${REPLY_USAGE}`);
    if (player.state.isMuted) return player.variants.sendOnConsoleMessage(MUTED_REPLY);

    const target = socialManager.replyTarget(player);
    if (!target) {
      return player.variants.sendOnConsoleMessage("`6>> That user is not online right now.``");
    }

    player.variants.sendOnConsoleMessage(await socialManager.sendPrivateMessage(player, target.tankIDName, message));
  },
});

registerCommand({
  name: "fc",
  description: "Send a friendcast to every online friend.",
  usage: "/fc <message>",
  cooldown: 0,
  hideEcho: true,
  execute(player, args) {
    const message = args.join(" ").replace(/`./g, "").trim();
    if (!message) return player.variants.sendOnConsoleMessage(FRIENDCAST_USAGE);
    if (player.state.isMuted) return player.variants.sendOnConsoleMessage(MUTED_REPLY);
    socialManager.friendcast(player, message);
  },
});

registerCommand({
  name: "ignore",
  description: "Ignore a player so their messages are hidden from you.",
  usage: "/ignore <name>",
  cooldown: 0,
  hideEcho: true,
  async execute(player, args) {
    const targetName = args.join(" ").trim();
    if (!targetName) return player.variants.sendOnConsoleMessage("`6>> Usage: /ignore <name>``");
    const target = socialManager.findOnlineByName(targetName);
    if (!target) {
      return player.variants.sendOnConsoleMessage("`6>> That person is not online right now.``");
    }
    await socialManager.ignorePlayer(player, target);
  },
});

registerCommand({
  name: "friends",
  description: "Open the friend list.",
  usage: "/friends",
  cooldown: 0,
  hideEcho: true,
  async execute(player) {
    if (!getSocialConfig().enable_friends) {
      return player.variants.sendOnConsoleMessage(
        "`6>> `4Oops:`` Friend stuff is disabled for performance/benchmarking reasons, will be back on soon.``",
      );
    }
    await showFriendMenu(player, false);
  },
});
