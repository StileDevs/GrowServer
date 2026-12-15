import type { PlayerTable } from "./players";
import type { AccountTable } from "./accounts";
import type { SessionTable } from "./sessions";
import type { VerificationTable } from "./verifications";
import type { WorldTable } from "./worlds";
import type { AchievementTable, FriendTable, IgnoreTable, NotebookTable, ReportTable } from "./social";
import type {
  ArtifactTable,
  BalloonScoreTable,
  FactionMemberTable,
  FactionScoreTable,
  FactionTable,
  MailTable,
  NoteTable,
  OrderTable,
  PetTable,
  SilkwormTable,
  VotwEntryTable,
  WorldRatingTable,
} from "./phase3";

export * from "./players";
export * from "./accounts";
export * from "./sessions";
export * from "./verifications";
export * from "./worlds";
export * from "./social";
export * from "./phase3";

/**
 * Main database schema interface definition for Kysely.
 */
export interface Database {
  players: PlayerTable;
  accounts: AccountTable;
  sessions: SessionTable;
  verifications: VerificationTable;
  worlds: WorldTable;
  friends: FriendTable;
  ignores: IgnoreTable;
  reports: ReportTable;
  achievements: AchievementTable;
  notebooks: NotebookTable;
  notes: NoteTable;
  mail: MailTable;
  factions: FactionTable;
  faction_members: FactionMemberTable;
  faction_scores: FactionScoreTable;
  balloon_scores: BalloonScoreTable;
  orders: OrderTable;
  world_ratings: WorldRatingTable;
  votw_entries: VotwEntryTable;
  pets: PetTable;
  silkworms: SilkwormTable;
  artifacts: ArtifactTable;
}
