import "server-only";
import { connection } from "next/server";
import { demoLeaderboard, demoMatches } from "./demo";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import { isOpen, type LeaderRow, type MatchView, type Tip } from "./types";

export async function getCurrentUser() {
  await connection(); // immer pro Anfrage rendern (nutzerabhängig)
  if (!isSupabaseConfigured) return { id: "demo-me", name: "Du", avatar_url: null as string | null, isAdmin: false };
  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return null;
  const { data: profile } = await supabase.from("profiles").select("display_name, avatar_url, is_admin").eq("id", data.user.id).single();
  return {
    id: data.user.id,
    name: profile?.display_name ?? data.user.email ?? "?",
    avatar_url: (profile?.avatar_url as string | null) ?? null,
    isAdmin: Boolean(profile?.is_admin),
  };
}

export async function getMatches(): Promise<MatchView[]> {
  await connection();
  if (!isSupabaseConfigured) return demoMatches();
  const supabase = await createClient();
  const user = await getCurrentUser();

  const { data: matches, error } = await supabase
    .from("matches")
    .select(
      "id, scheduled_at, status, score1, score2, round:rounds(id,name,sets_to_win), p1:players!matches_player1_id_fkey(*), p2:players!matches_player2_id_fkey(*)",
    )
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);

  // RLS liefert: eigene Tipps immer, fremde nur nach Tippschluss
  const { data: tips } = await supabase.from("tips").select("user_id, match_id, score1, score2");
  const byMatch = new Map<number, (Tip & { user_id: string })[]>();
  (tips ?? []).forEach((t) => byMatch.set(t.match_id, [...(byMatch.get(t.match_id) ?? []), t]));

  return (matches ?? []).map((m) => {
    const all = byMatch.get(m.id) ?? [];
    const mine = all.find((t) => t.user_id === user?.id) ?? null;
    const base = m as unknown as Omit<MatchView, "myTip" | "dist" | "tipCount">;
    const open = isOpen(base);
    let dist: [number, number] | null = null;
    if (!open && all.length) {
      const p1 = all.filter((t) => t.score1 > t.score2).length;
      const pct = Math.round((p1 / all.length) * 100);
      dist = [pct, 100 - pct];
    }
    return { ...base, myTip: mine, dist, tipCount: all.length };
  });
}

export async function getLeaderboard(): Promise<LeaderRow[]> {
  await connection();
  if (!isSupabaseConfigured) return demoLeaderboard();
  const supabase = await createClient();
  const { data, error } = await supabase.from("leaderboard").select("*").order("points", { ascending: false });
  if (error) throw new Error(error.message);
  return data as LeaderRow[];
}
