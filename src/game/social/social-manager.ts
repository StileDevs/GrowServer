import { Collection } from "../../utils/collection";
import { PlayerDB } from "../../database/services/player-db";
import { getSocialConfig } from "../../configs/server-config";
import type { Player } from "../player";
import { serverManager } from "../server/server-manager";
import {
  FRIENDCAST_NO_COOLDOWN_BITS,
  FRIEND_REQUEST_RANGE_PX,
  SOCIAL_SETTINGS,
  createSocialPlayerState,
  type SocialPlayerState,
} from "./social-types";

/**
 * Friends, ignore lists, private messages, friendcast and warp-to-friend.
 * Persisted relations live in the player registries; only per-connection
 * preferences are kept here.
 */
export class SocialManager {
  private states: Collection<string, SocialPlayerState> = new Collection();

  /** Loads both relation registries once the player has a database id. */
  public async ensureLoaded(player: Player): Promise<void> {
    await Promise.all([player.friends.ensureLoaded(), player.ignores.ensureLoaded()]);
  }

  public getMenuShowAll(player: Player): boolean {
    return this.state(player).menuShowAll;
  }

  public setMenuShowAll(player: Player, showAll: boolean): void {
    this.state(player).menuShowAll = showAll;
  }

  /** Online friends of a player, in the order the database returned them. */
  public onlineFriends(player: Player): Player[] {
    const friends: Player[] = [];
    for (const id of player.friends.ids()) {
      const online = this.onlinePlayer(id);
      if (online) friends.push(online);
    }
    return friends;
  }

  public onlinePlayer(playerId: number): Player | undefined {
    return serverManager.players.find((other) => other.playerId === playerId);
  }

  /** Retail resolves `/msg` names by exact match first, then by prefix. */
  public findOnlineByName(name: string): Player | undefined {
    const lower = name.replace(/^[@/]/, "").trim().toLowerCase();
    if (!lower) return undefined;
    const exact = serverManager.players.find(
      (other) => other.tankIDName.toLowerCase() === lower || other.displayName.toLowerCase() === lower,
    );
    if (exact) return exact;
    return serverManager.players.find(
      (other) => other.tankIDName.toLowerCase().startsWith(lower) || other.displayName.toLowerCase().startsWith(lower),
    );
  }

  /**
   * Friend request flow of `ClientFriend::OnInitiateFriendRequest`. A second
   * click on the requester completes the pair immediately.
   */
  public async initiateFriendRequest(player: Player, target: Player): Promise<void> {
    if (target === player) return;
    await Promise.all([this.ensureLoaded(player), this.ensureLoaded(target)]);

    const name = target.displayName;
    const config = getSocialConfig();

    if (target.ignores.has(player.playerId)) {
      player.sendTextBubble(`\`5[\`\`Sorry, but ${name} is totally ignoring you.\`5]\`\``);
      return;
    }
    if (player.ignores.has(target.playerId)) {
      player.sendTextBubble("`5You can't friend someone you're already ignoring.``");
      return;
    }
    if (player.friends.has(target.playerId)) {
      player.sendTextBubble("That's already my friend!");
      return;
    }
    if (player.friends.size >= config.max_friends) {
      player.sendTextBubble("You've got too many friends!  Remove some old ones maybe?");
      return;
    }
    if (target.friends.size >= config.max_friends) {
      player.sendTextBubble("Hmm, that player has already reached the maximum friends allowed.");
      return;
    }
    if (player.getSettingsBit(SOCIAL_SETTINGS.FRIEND_REQUESTS_DISABLED)) {
      player.sendTextBubble("Adding friends have been disabled in the personal settings on this device, from the Options menu.");
      return;
    }

    const distance = Math.hypot(player.state.x - target.state.x, player.state.y - target.state.y);
    if (distance > FRIEND_REQUEST_RANGE_PX) {
      player.sendTextBubble(`\`5[\`\`\`4Too far away\`\` - Stand closer to ${name} first!\`5]\`\``);
      return;
    }
    if (target.getSettingsBit(SOCIAL_SETTINGS.FRIEND_REQUESTS_DISABLED)) {
      player.sendTextBubble("That user has chosen to not see friend requests.");
      return;
    }

    if (this.state(target).pendingFriendRequestTargetId === player.playerId) {
      await this.addFriendPair(player, target);
      return;
    }

    this.state(player).pendingFriendRequestTargetId = target.playerId;
    player.sendTextBubble(`\`5[\`\`Friend request sent to ${name}\`5]\`\``);
    target.variants.sendOnConsoleMessage(
      "`3FRIEND REQUEST:`` You've received a `wfriend request`` from " +
        player.formattedName +
        "! To accept, click the `wwrench by his/her name`` and then choose `wAdd as friend``.",
    );
    target.sendSfx("audio/tip_start.wav");
  }

  /** Writes both directions, refreshes both caches and announces it to both. */
  private async addFriendPair(a: Player, b: Player): Promise<void> {
    await a.friends.add(b.playerId);
    b.friends.syncAdd(a.playerId);
    this.clearPending(a, b);

    a.variants.sendOnConsoleMessage(`\`3FRIEND ADDED:\`\` You're now friends with ${b.displayName}!`);
    b.variants.sendOnConsoleMessage(`\`3FRIEND ADDED:\`\` You're now friends with ${a.displayName}!`);
    a.variants.sendOnUpdateFriends();
    b.variants.sendOnUpdateFriends();
  }

  private clearPending(a: Player, b: Player): void {
    if (this.state(a).pendingFriendRequestTargetId === b.playerId) this.state(a).pendingFriendRequestTargetId = null;
    if (this.state(b).pendingFriendRequestTargetId === a.playerId) this.state(b).pendingFriendRequestTargetId = null;
  }

  /** Removes a friendship in both directions and tells the online friend. */
  public async removeFriend(player: Player, friendPlayerId: number): Promise<void> {
    await player.friends.ensureLoaded();
    await player.friends.remove(friendPlayerId);

    const online = this.onlinePlayer(friendPlayerId);
    if (online) {
      online.friends.syncRemove(player.playerId);
      online.variants.sendOnConsoleMessage(`\`3FRIEND ALERT:\`\` ${player.displayName} has removed you as a friend.`);
      online.variants.sendOnUpdateFriends();
    }
    player.variants.sendOnUpdateFriends();
  }

  public async ignorePlayer(player: Player, target: Player): Promise<void> {
    if (target === player) {
      player.sendTextBubble("Don't look now, but that person is `5IN YOUR HOUSE``!");
      return;
    }
    await this.ensureLoaded(player);

    const name = target.displayName;
    if (player.friends.has(target.playerId)) {
      player.sendTextBubble(
        `\`5Um, you'll have to remove \`w${name}\`\` from your Friends List first.  Why do you want to ignore a friend, anyway?!\`\``,
      );
      return;
    }
    if (player.ignores.has(target.playerId)) {
      player.sendTextBubble(`That jerk \`5${name}\`\` is already being ignored!`);
      return;
    }
    if (player.ignores.size >= getSocialConfig().max_ignores) {
      player.sendTextBubble(
        "Woah, you've reached the max people that you can ignore.  Until we raise the limit, you'll have to remove some ignored people from  the `5Friend List`` first.",
      );
      return;
    }

    await player.ignores.add(target.playerId);
    player.variants.sendOnUpdateFriends();
    player.sendTextBubble(
      `\`4PERSON IGNORED!  \`\`Ok, you won't see messages from \`5${name}\`\`.  If you change your mind, you can remove him/her from ignore by using the \`5Friends List\`\`.`,
    );
  }

  public async removeIgnore(player: Player, ignoredPlayerId: number): Promise<void> {
    await player.ignores.ensureLoaded();
    await player.ignores.remove(ignoredPlayerId);
    player.variants.sendOnUpdateFriends();
  }

  /** Mirrors `CanSeeLocationOfFriend` for the GrowServer role model. */
  public canSeeLocation(viewer: Player, target: Player): boolean {
    let visible = !target.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION);
    if (viewer.isModerator && !target.isModerator) visible = false;
    if (viewer.isDeveloper) visible = true;
    return visible;
  }

  /**
   * Delivers a private message and returns the console summary the sender
   * receives. The caller decides where that summary is printed.
   */
  public async sendPrivateMessage(from: Player, targetName: string, message: string): Promise<string> {
    await this.ensureLoaded(from);
    const clean = targetName.replace(/^[@/]/, "").trim();
    const target = this.findOnlineByName(clean);
    if (!target) {
      return `\`6>> No one online who has a name starting with \`$${clean}\`\``;
    }
    await target.ignores.ensureLoaded();

    const notes: string[] = [];
    if (from.ignores.has(target.playerId)) {
      notes.push(" (`4Note: ``You can't send messages to people you are currently ignoring)");
    }
    if (target.ignores.has(from.playerId)) {
      return "`6>> `4SYSTEM``: That user is ignoring you." + notes.join("");
    }

    target.variants.sendOnMsg(from.displayName, message, from.playerId, 0);
    this.state(target).lastPmTargetPlayerId = from.playerId;
    return `\`6>> (Sent to ${target.formattedName}\`\`)` + notes.join("");
  }

  /** Last player who sent a private message to this player, if still online. */
  public replyTarget(player: Player): Player | undefined {
    const id = this.state(player).lastPmTargetPlayerId;
    return id === null ? undefined : this.onlinePlayer(id);
  }

  public hasReplyTarget(player: Player): boolean {
    return this.state(player).lastPmTargetPlayerId !== null;
  }

  public friendcastCooldownLeft(player: Player): number {
    return Math.max(0, this.state(player).friendcastCooldownAt - Date.now());
  }

  /** Broadcasts a message to every online friend with notifications enabled. */
  public friendcast(player: Player, message: string): void {
    const config = getSocialConfig();
    if (config.friendcast_cooldown_ms <= 0) {
      player.variants.sendOnConsoleMessage(
        "`6>> `4Oops:`` The Friendcast feature has been disabled for now.  Maybe it was too laggy or something, try again later.``",
      );
      return;
    }

    const left = this.friendcastCooldownLeft(player);
    if (left >= 1000) {
      player.variants.sendOnConsoleMessage(
        `\`6>> Oops, you'll have to wait ${Math.ceil(left / 1000)} seconds before you can Friendcast again.`,
      );
      return;
    }

    const recipients = this.onlineFriends(player).filter(
      (friend) => !friend.getSettingsBit(SOCIAL_SETTINGS.HIDE_FRIEND_NOTIFICATIONS),
    );
    if (recipients.length === 0) {
      player.variants.sendOnConsoleMessage(">> `3None of your friends are online right now!");
      return;
    }

    const world = player.currentWorld;
    const text = player.getSettingsBit(SOCIAL_SETTINGS.HIDE_LOCATION)
      ? `\`3 >> Friendcast from \`5${player.displayName}\`\`> ${message}`
      : `\`3 >> Friendcast from \`5${player.displayName}\`\` (\`w${world}\`\`) > ${message}`;

    this.resetFriendcastCooldown(player);
    for (const friend of recipients) {
      friend.variants.sendOnFriendMsg(player.displayName, text, player.playerId, 0);
    }

    player.variants.sendOnConsoleMessage(
      recipients.length === 1
        ? "`3>> You friendcasted to `w1`` person online."
        : `\`3>> You friendcasted to \`w${recipients.length}\`\` people online.`,
    );
  }

  private resetFriendcastCooldown(player: Player): void {
    if ((player.settingsFlags & FRIENDCAST_NO_COOLDOWN_BITS) !== 0) return;
    this.state(player).friendcastCooldownAt = Date.now() + getSocialConfig().friendcast_cooldown_ms;
  }

  /** Warps the player into an online friend's world, like `WarpToFriend`. */
  public async warpToFriend(player: Player, friendPlayerId: number): Promise<void> {
    if (!player.world || !getSocialConfig().warp_to_friend) return;
    if (player.isModerator && !player.isDeveloper) return;
    await player.friends.ensureLoaded();
    if (!player.friends.has(friendPlayerId)) {
      player.sendTextBubble("That user is no longer your friend.  People can be cruel.");
      return;
    }

    const target = this.onlinePlayer(friendPlayerId);
    if (!target || !target.world) {
      player.sendTextBubble("Can't goto friend, not online anymore!");
      return;
    }
    if (target.world === player.world) {
      player.sendTextBubble("You want to warp to the same world you're in?  That's illogical, captain.");
      return;
    }
    if (!this.canSeeLocation(player, target)) {
      player.sendTextBubble("Some friends don't want to be found.");
      return;
    }

    const worldName = target.world.name;
    player.variants.sendOnTextOverlay(`Moving to friend location (\`2${worldName}\`\`)`);
    player.variants.sendOnPlayPositioned("audio/object_spawn.wav", player.netID);
    player.variants.sendOnSetFreezeState(player.netID, true);
    await new Promise((resolve) => setTimeout(resolve, 600));
    await player.enterWorld(worldName);
  }

  /** Usernames for offline dialog entries, loaded in one database round trip. */
  public async usernamesFor(ids: number[]): Promise<Collection<number, string>> {
    const names: Collection<number, string> = new Collection();
    await Promise.all(
      ids.map(async (id) => {
        const online = this.onlinePlayer(id);
        if (online) {
          names.set(id, online.tankIDName);
          return;
        }
        const record = await PlayerDB.getById(id);
        if (record) names.set(id, record.name);
      }),
    );
    return names;
  }

  public onPlayerLeft(player: Player): void {
    this.state(player).menuShowAll = false;
  }

  public onDisconnect(player: Player): void {
    this.states.delete(player.id);
  }

  private state(player: Player): SocialPlayerState {
    let state = this.states.get(player.id);
    if (!state) {
      state = createSocialPlayerState();
      this.states.set(player.id, state);
    }
    return state;
  }
}

export const socialManager = new SocialManager();
