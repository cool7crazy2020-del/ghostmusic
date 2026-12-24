import type { Database } from "@/integrations/supabase/types";

export type Room = Database["public"]["Tables"]["rooms"]["Row"];
export type RoomPlayer = Database["public"]["Tables"]["room_players"]["Row"];
export type Round = Database["public"]["Tables"]["rounds"]["Row"];
export type Submission = Database["public"]["Tables"]["submissions"]["Row"];
export type Vote = Database["public"]["Tables"]["votes"]["Row"];
export type Profile = Database["public"]["Tables"]["profiles"]["Row"];
export type Artist = Database["public"]["Tables"]["artists"]["Row"];

export type BattleMode = "battle" | "draft" | "koth" | "freestyle";
export type RoomVisibility = "public" | "private";
export type TieBreak = "random" | "host" | "rematch";

export interface RoomSummary extends Room {
  playerCount: number;
}

export interface RoomSnapshot {
  room: Room;
  players: RoomPlayer[];
  rounds: Round[];
  submissions: Submission[];
  votes: Vote[];
}

export const MODE_INFO: Record<BattleMode, { name: string; short: string; description: string }> = {
  battle: { name: "Song Battle", short: "Random artists", description: "Get a surprise artist and defend their best song." },
  draft: { name: "Draft", short: "Claim your artist", description: "Take turns picking artists from a shared draft board." },
  koth: { name: "King of the Hill", short: "Dethrone the champion", description: "Win the round to take the crown, then defend it." },
  freestyle: { name: "Freestyle", short: "Bring any artist", description: "Choose your own artist and make the room feel your pick." },
};

export const PHASE_LABELS: Record<string, string> = {
  lobby: "Lobby",
  draft: "Artist draft",
  submitting: "Song submissions",
  listening: "Listening party",
  voting: "Live voting",
  tiebreak: "Host tie-break",
  results: "Round results",
  finished: "Battle complete",
};

export function isBattleMode(value: string): value is BattleMode {
  return value in MODE_INFO;
}

export function currentRound(snapshot: RoomSnapshot): Round | undefined {
  return snapshot.rounds.find((round) => round.round_number === snapshot.room.current_round);
}

export function currentSubmissions(snapshot: RoomSnapshot): Submission[] {
  const round = currentRound(snapshot);
  return round ? snapshot.submissions.filter((submission) => submission.round_id === round.id) : [];
}

export function playerName(players: RoomPlayer[], userId: string | null | undefined): string {
  return players.find((player) => player.user_id === userId)?.display_name ?? "Unknown player";
}

export function formatTimer(seconds: number): string {
  const safe = Math.max(0, seconds);
  return `${Math.floor(safe / 60)}:${String(safe % 60).padStart(2, "0")}`;
}
