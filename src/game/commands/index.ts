// the built-in commands register themselves into the registry on import
import "./core-commands";
import "./emote-commands";
import "../social/social-commands";
import "../moderation/moderation-commands";
import "../achievements/achievement-commands";

export * from "./registry";
