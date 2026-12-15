/**
 * Bits of `Player.settingsFlags` owned by the social system. The official
 * client stores the inverted value for the public-facing checkboxes, so a set
 * bit hides the feature.
 */
export const SOCIAL_SETTINGS = {
  /** Friend requests and incoming friend adds are refused. */
  FRIEND_REQUESTS_DISABLED: 0x2,
  /** The player's current world is hidden from the friend list. */
  HIDE_LOCATION: 0x20000,
  /** Friendcast and friend notifications are not delivered. */
  HIDE_FRIEND_NOTIFICATIONS: 0x40000,
} as const;

/** Accounts with these bits set ignore the friendcast cooldown. */
export const FRIENDCAST_NO_COOLDOWN_BITS = 0x204;

/** Maximum distance (in pixels) between two players for a friend request. */
export const FRIEND_REQUEST_RANGE_PX = 96;

/** Per-connection social state that never reaches the database. */
export interface SocialPlayerState {
  /** Whether the friend list currently includes offline friends and ignores. */
  menuShowAll: boolean;
  /** Timestamp (ms) before which `/fc` is rejected. */
  friendcastCooldownAt: number;
  /** Database id of the last player who sent a private message here. */
  lastPmTargetPlayerId: number | null;
  /** Database id of the player a friend request was sent to, if still pending. */
  pendingFriendRequestTargetId: number | null;
}

export function createSocialPlayerState(): SocialPlayerState {
  return {
    menuShowAll: false,
    friendcastCooldownAt: 0,
    lastPmTargetPlayerId: null,
    pendingFriendRequestTargetId: null,
  };
}
