/** Punish actions offered by the moderator dialog. Durations in milliseconds, null means permanent. */
export interface PunishAction {
  id: string;
  label: string;
  kind: "mute" | "ban" | "unban" | "unmute";
  durationMs: number | null;
  icon?: string;
}

const DAY_MS = 24 * 60 * 60 * 1000;

/** Punish buttons in the retail `punish` dialog order. */
export const PUNISH_ACTIONS: PunishAction[] = [
  { id: "mute_1d", label: "Mute 1 day", kind: "mute", durationMs: DAY_MS },
  { id: "mute_7d", label: "Mute 7 days", kind: "mute", durationMs: 7 * DAY_MS },
  { id: "mute_perm", label: "Permamute", kind: "mute", durationMs: null },
  { id: "unmute", label: "Unmute", kind: "unmute", durationMs: null },
  { id: "ban_14_dgh", label: "<-- 2 week DGH", kind: "ban", durationMs: 14 * DAY_MS },
  { id: "ban_30_dgh", label: "<-- 4 week DGH", kind: "ban", durationMs: 30 * DAY_MS },
  { id: "ban_60_dgh", label: "<-- 8 week DGH", kind: "ban", durationMs: 60 * DAY_MS },
  { id: "ban_750_dgh", label: "<-- Perma ban DGH", kind: "ban", durationMs: null },
  { id: "ban_750_badstuffonalts", label: "<-- Perma ban for bad stuff on alt(s)", kind: "ban", durationMs: null },
  { id: "ban_14_badstuffonalts", label: "<-- 2 week ban for bad stuff on alt(s)", kind: "ban", durationMs: 14 * DAY_MS },
  { id: "ban_750_hacker", label: "<-- Perma ban for hacker", kind: "ban", durationMs: null },
  { id: "fban", label: "<-- Fake auto-ban (use for hackers, confuses them, online only)", kind: "ban", durationMs: 20000 },
];

/** One row of the reported-world list. */
export interface ReportedWorldSummary {
  name: string;
  count: number;
}
