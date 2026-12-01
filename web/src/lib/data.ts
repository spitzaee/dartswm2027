import "server-only";
import { connection } from "next/server";
import {
  BONUS_CATEGORIES, bonusLockTime, bonusPoints, categoryStatus, tournamentState,
  type BonusTip, type CategoryStatus, type StatKey,
} from "./bonus";
import { demoLeaderboard, demoMatches, demoPlayers } from "./demo";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import { isOpen, type LeaderRow, type MatchView, type Player, type Tip } from "./types";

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
      "id, bracket_pos, scheduled_at, status, score1, score2, round:rounds(id,name,sets_to_win), p1:players!matches_player1_id_fkey(*), p2:players!matches_player2_id_fkey(*)",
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

export async function getPlayers(): Promise<Player[]> {
  await connection();
  if (!isSupabaseConfigured) return demoPlayers();
  const supabase = await createClient();
  const { data, error } = await supabase.from("players").select("*");
  if (error) throw new Error(error.message);
  return data as Player[];
}

async function getBonusTipsAndStats(): Promise<{ tips: BonusTip[]; stats: Partial<Record<StatKey, number | null>> }> {
  if (!isSupabaseConfigured) return { tips: [], stats: {} };
  const supabase = await createClient();
  const [tips, stats] = await Promise.all([
    supabase.from("bonus_tips").select("user_id, category, player_ids, number_value"),
    supabase.from("tournament_stats").select("key, value"),
  ]);
  return {
    tips: (tips.data ?? []) as BonusTip[],
    stats: Object.fromEntries((stats.data ?? []).map((s) => [s.key, s.value])),
  };
}

export type BonusData = {
  players: Player[];
  myTips: Record<string, { player_ids: number[]; number_value: number | null }>;
  lockAt: number | null;
  /** Tippschluss zum Zeitpunkt der Anfrage bereits vorbei */
  locked: boolean;
  statuses: Record<string, CategoryStatus>;
  myPoints: Record<string, number>;
  /** Wie oft wurde welcher Spieler / welche Zahl getippt (nur nach Tippschluss) */
  distribution: Record<string, { label: string; count: number }[]>;
  tipCount: number;
};

export async function getBonusData(matches: MatchView[]): Promise<BonusData> {
  const [user, players, { tips, stats }] = await Promise.all([getCurrentUser(), getPlayers(), getBonusTipsAndStats()]);
  const state = tournamentState(matches);
  const statuses = Object.fromEntries(BONUS_CATEGORIES.map((c) => [c.id, categoryStatus(c, state, players, stats)]));
  const points = bonusPoints(tips, statuses);
  const lockAt = isSupabaseConfigured ? bonusLockTime(matches) : null; // Demo: immer offen

  const myTips: BonusData["myTips"] = {};
  for (const t of tips.filter((t) => t.user_id === user?.id)) {
    myTips[t.category] = { player_ids: t.player_ids, number_value: t.number_value };
  }

  const names = new Map(players.map((p) => [p.id, p.name]));
  const distribution: BonusData["distribution"] = {};
  const locked = lockAt !== null && Date.now() >= lockAt;
  if (locked) {
    for (const c of BONUS_CATEGORIES) {
      const counts = new Map<string, number>();
      for (const t of tips.filter((t) => t.category === c.id)) {
        const labels = c.kind === "estimate"
          ? t.number_value !== null ? [String(t.number_value)] : []
          : t.player_ids.map((id) => names.get(id) ?? "?");
        labels.forEach((l) => counts.set(l, (counts.get(l) ?? 0) + 1));
      }
      distribution[c.id] = [...counts].map(([label, count]) => ({ label, count })).sort((a, b) => b.count - a.count);
    }
  }

  return {
    players, myTips, lockAt, locked, statuses, distribution,
    myPoints: (user && points.get(user.id)) || {},
    tipCount: new Set(tips.map((t) => t.user_id)).size,
  };
}

export async function getLeaderboard(): Promise<LeaderRow[]> {
  await connection();
  if (!isSupabaseConfigured) return demoLeaderboard();
  const supabase = await createClient();
  const [{ data, error }, matches, players, { tips, stats }] = await Promise.all([
    supabase.from("leaderboard").select("*"),
    getMatches(),
    getPlayers(),
    getBonusTipsAndStats(),
  ]);
  if (error) throw new Error(error.message);

  const state = tournamentState(matches);
  const statuses = Object.fromEntries(BONUS_CATEGORIES.map((c) => [c.id, categoryStatus(c, state, players, stats)]));
  const bonus = bonusPoints(tips, statuses);

  return (data as LeaderRow[])
    .map((r) => {
      const b = Object.values(bonus.get(r.user_id) ?? {}).reduce((s, x) => s + x, 0);
      return { ...r, bonus_points: b, points: r.points + b };
    })
    .sort((a, b) => b.points - a.points || b.exact_hits - a.exact_hits);
}
