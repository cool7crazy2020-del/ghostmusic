import { supabase } from "@/integrations/supabase/client";
import type { BattleMode, Profile, RoomSnapshot, RoomSummary, RoomVisibility, TieBreak } from "./types";

export async function fetchPublicRooms(): Promise<RoomSummary[]> {
  const { data: rooms, error } = await supabase
    .from("rooms")
    .select("*")
    .eq("visibility", "public")
    .neq("status", "finished")
    .order("updated_at", { ascending: false })
    .limit(24);
  if (error) throw error;
  if (!rooms.length) return [];
  const { data: players, error: playersError } = await supabase
    .from("room_players")
    .select("room_id")
    .in("room_id", rooms.map((room) => room.id));
  if (playersError) throw playersError;
  return rooms.map((room) => ({ ...room, playerCount: players.filter((player) => player.room_id === room.id).length }));
}

export async function fetchRoomSnapshot(roomId: string): Promise<RoomSnapshot | null> {
  const { data: room, error } = await supabase.from("rooms").select("*").eq("id", roomId).maybeSingle();
  if (error) throw error;
  if (!room) return null;
  const [players, rounds, submissions, votes] = await Promise.all([
    supabase.from("room_players").select("*").eq("room_id", roomId).order("seat"),
    supabase.from("rounds").select("*").eq("room_id", roomId).order("round_number"),
    supabase.from("submissions").select("*").eq("room_id", roomId).order("created_at"),
    supabase.from("votes").select("*").eq("room_id", roomId),
  ]);
  for (const result of [players, rounds, submissions, votes]) if (result.error) throw result.error;
  return { room, players: players.data ?? [], rounds: rounds.data ?? [], submissions: submissions.data ?? [], votes: votes.data ?? [] };
}

export async function createRoom(input: { mode: BattleMode; visibility: RoomVisibility; topic: string; maxSeats: number; timerSeconds: number; tieBreak: TieBreak }): Promise<string> {
  const { data, error } = await supabase.rpc("create_room", {
    p_mode: input.mode,
    p_visibility: input.visibility,
    p_topic: input.topic || "Best song",
    p_max_seats: input.maxSeats,
    p_timer_seconds: input.timerSeconds,
    p_tie_break: input.tieBreak,
  });
  if (error) throw error;
  const { data: room, error: roomError } = await supabase.from("rooms").select("code").eq("id", data).single();
  if (roomError) throw roomError;
  return room.code;
}

export async function joinRoom(code: string): Promise<string> {
  const { data, error } = await supabase.rpc("join_room", { p_code: code });
  if (error) throw error;
  const { data: room, error: roomError } = await supabase.from("rooms").select("code").eq("id", data).single();
  if (roomError) throw roomError;
  return room.code;
}

export async function quickPlay(): Promise<string> {
  const rooms = await fetchPublicRooms();
  const open = rooms.find((room) => room.mode === "battle" && room.status === "lobby" && room.playerCount < room.max_seats);
  if (open) return joinRoom(open.code);
  return createRoom({ mode: "battle", visibility: "public", topic: "Best song", maxSeats: 2, timerSeconds: 90, tieBreak: "random" });
}

export async function fetchLeaderboard(): Promise<Profile[]> {
  const { data, error } = await supabase.from("profiles").select("*").order("xp", { ascending: false }).order("id").limit(30);
  if (error) throw error;
  return data;
}

export async function fetchProfile(userId: string): Promise<Profile | null> {
  const { data, error } = await supabase.from("profiles").select("*").eq("id", userId).maybeSingle();
  if (error) throw error;
  return data;
}
