import "server-only";
import { connection } from "next/server";
import {
  BONUS_CATEGORIES, bonusLockTime, bonusPoints, categoryStatus, eligiblePlayers, estimateDead, pickState, tournamentState,
  type BonusTip, type CategoryStatus, type PickState, type StatKey,
} from "./bonus";
import { demoLeaderboard, demoMatches, demoPlayers } from "./demo";
import { createClient } from "./supabase/server";
import { isSupabaseConfigured } from "./supabase/config";
import { isOpen, tipPoints, type LeaderRow, type MatchView, type Player, type Tip } from "./types";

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
      "*, round:rounds(id,name,sets_to_win), p1:players!matches_player1_id_fkey(*), p2:players!matches_player2_id_fkey(*)",
    )
    .neq("status", "cancelled")
    .order("scheduled_at", { ascending: true, nullsFirst: false });
  if (error) throw new Error(error.message);

  // RLS liefert: eigene Tipps immer, fremde nur nach Tippschluss
  const { data: tips } = await supabase.from("tips").select("user_id, match_id, score1, score2");
  const byMatch = new Map<number, (Tip & { user_id: string })[]>();
  (tips ?? []).forEach((t) => byMatch.set(t.match_id, [...(byMatch.get(t.match_id) ?? []), t]));

  const sorted = [...(matches ?? [])].sort((a, b) =>
    (a.scheduled_at ?? "9999").localeCompare(b.scheduled_at ?? "9999") || (a.match_no ?? 999) - (b.match_no ?? 999) || a.bracket_pos - b.bracket_pos);

  return sorted.map((m) => {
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

export type UserTip = Tip & { user_id: string };

/** Alle sichtbaren Tipps zu den angegebenen Spielen. RLS liefert fremde Tipps erst nach Tippschluss,
 *  deshalb zusätzlich, wer bei offenen Spielen schon getippt hat (ohne Ergebnis). */
export async function getTipsFor(matches: MatchView[], userIds: string[], meId?: string): Promise<{ tips: UserTip[]; tipped: Set<string> }> {
  if (!matches.length) return { tips: [], tipped: new Set() };
  if (!isSupabaseConfigured) return demoTips(matches, userIds, meId);
  const supabase = await createClient();
  const ids = matches.map((m) => m.id);
  const [{ data }, { data: done }] = await Promise.all([
    supabase.from("tips").select("user_id, match_id, score1, score2").in("match_id", ids),
    supabase.rpc("tipped_users", { match_ids: ids }),
  ]);
  const tips = (data ?? []) as UserTip[];
  const tipped = new Set<string>(tips.map((t) => `${t.user_id}:${t.match_id}`));
  ((done ?? []) as { user_id: string; match_id: number }[]).forEach((t) => tipped.add(`${t.user_id}:${t.match_id}`));
  return { tips, tipped };
}

/** Demo: feste Beispieltipps, eigene = myTip */
function demoTips(matches: MatchView[], userIds: string[], meId?: string) {
  const tips: UserTip[] = [];
  userIds.forEach((u, ui) => matches.forEach((m, mi) => {
    if (u === meId) { if (m.myTip) tips.push({ ...m.myTip, user_id: u }); return; }
    const h = (ui * 7 + mi * 3) % 11;
    if (isOpen(m) && h > 6) return;
    const win = m.round.sets_to_win, lose = h % win;
    tips.push(h % 3 ? { user_id: u, match_id: m.id, score1: win, score2: lose } : { user_id: u, match_id: m.id, score1: lose, score2: win });
  }));
  const tipped = new Set(tips.map((t) => `${t.user_id}:${t.match_id}`));
  return { tips: tips.filter((t) => t.user_id === meId || !matches.find((m) => m.id === t.match_id && isOpen(m))), tipped };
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

/* ---------- Detailansicht eines Tippers ---------- */
export type TipperGame = {
  match: MatchView;
  tip: { score1: number; score2: number } | null;
  points: number | null;   // null = Spiel noch nicht beendet
};

export type TipperBonus = {
  categoryId: string;
  player_ids: number[];
  number_value: number | null;
  points: number | null;   // null = Kategorie noch nicht entschieden
  status: CategoryStatus;
};

export type TipperDetail = {
  user: { id: string; name: string; avatar_url: string | null };
  isMe: boolean;
  rank: number | null;
  total: number;
  gamePoints: number;
  bonusPoints: number;
  exactHits: number;
  games: TipperGame[];            // nur Spiele, deren Tipps sichtbar sind
  hiddenGames: number;            // noch offene Spiele (Tipps anderer sind bis zum Tippschluss geheim)
  bonusVisible: boolean;
  bonus: TipperBonus[];
  players: Player[];
};

/** Reihenfolge: laufende Spiele, dann die zuletzt beendeten, dann kommende */
function byRelevance(a: TipperGame, b: TipperGame) {
  const order = (m: MatchView) => (m.status === "live" ? 0 : m.status === "finished" ? 1 : 2);
  const oa = order(a.match), ob = order(b.match);
  if (oa !== ob) return oa - ob;
  const cmp = (a.match.scheduled_at ?? "").localeCompare(b.match.scheduled_at ?? "");
  return oa === 1 ? -cmp : cmp;
}

export async function getTipperDetail(userId: string): Promise<TipperDetail | null> {
  const [me, matches, board, players] = await Promise.all([getCurrentUser(), getMatches(), getLeaderboard(), getPlayers()]);
  const rankIdx = board.findIndex((r) => r.user_id === userId);
  const row = board[rankIdx];
  const isMe = me?.id === userId;

  // Demo-Modus: Beispiel-Tipps = die eigenen Demo-Tipps
  if (!isSupabaseConfigured) {
    if (!row) return null;
    const games = matches.filter((m) => !isOpen(m)).map((m) => ({
      match: m, tip: m.myTip ? { score1: m.myTip.score1, score2: m.myTip.score2 } : null,
      points: tipPoints(m),
    })).sort(byRelevance);
    return {
      user: { id: userId, name: row.display_name, avatar_url: row.avatar_url }, isMe, rank: rankIdx + 1,
      total: row.points, gamePoints: row.points - (row.bonus_points ?? 0), bonusPoints: row.bonus_points ?? 0,
      exactHits: row.exact_hits, games, hiddenGames: matches.length - games.length,
      bonusVisible: false, bonus: [], players,
    };
  }

  const supabase = await createClient();
  const [{ data: profile }, { data: tips }, { tips: bonusTips, stats }] = await Promise.all([
    supabase.from("profiles").select("id, display_name, avatar_url").eq("id", userId).maybeSingle(),
    supabase.from("tips").select("match_id, score1, score2").eq("user_id", userId),
    getBonusTipsAndStats(),
  ]);
  if (!profile) return null;

  // Spiele: RLS liefert fremde Tipps nur nach Tippschluss – offene Spiele bleiben geheim
  const tipBy = new Map((tips ?? []).map((t) => [t.match_id, t]));
  const visible = matches.filter((m) => isMe || !isOpen(m));
  const games: TipperGame[] = visible
    .map((m) => {
      const t = tipBy.get(m.id);
      const tip = t ? { score1: t.score1, score2: t.score2 } : null;
      return { match: m, tip, points: tipPoints({ ...m, myTip: t ? { match_id: m.id, ...tip! } : null }) };
    })
    .sort(byRelevance);

  // Bonus: Punkte über alle Tipps berechnen (Schätzfragen brauchen den Vergleich), dann nur diesen Tipper zeigen
  const state = tournamentState(matches);
  const statuses = Object.fromEntries(BONUS_CATEGORIES.map((c) => [c.id, categoryStatus(c, state, players, stats)]));
  const points = bonusPoints(bonusTips, statuses).get(userId) ?? {};
  const lockAt = bonusLockTime(matches);
  const bonusVisible = isMe || (lockAt !== null && Date.now() >= lockAt);
  const mine = bonusTips.filter((t) => t.user_id === userId);
  const bonus: TipperBonus[] = BONUS_CATEGORIES.map((c) => {
    const t = mine.find((x) => x.category === c.id);
    return {
      categoryId: c.id, player_ids: t?.player_ids ?? [], number_value: t?.number_value ?? null,
      points: statuses[c.id].decided ? points[c.id] ?? 0 : null, status: statuses[c.id],
    };
  });

  return {
    user: { id: profile.id, name: profile.display_name, avatar_url: profile.avatar_url },
    isMe, rank: row ? rankIdx + 1 : null,
    total: row?.points ?? 0, bonusPoints: row?.bonus_points ?? 0,
    gamePoints: (row?.points ?? 0) - (row?.bonus_points ?? 0), exactHits: row?.exact_hits ?? 0,
    games, hiddenGames: matches.length - visible.length, bonusVisible, bonus, players,
  };
}

/* ---------- Bonustipps aller Tipper ---------- */
export type OverviewTipper = { user_id: string; name: string; avatar_url: string | null };

export type OverviewPick = {
  player: Player;
  state: PickState;
  tippers: OverviewTipper[];
  /** Mehr als die Hälfte hat ihn getippt: diese Tipper NICHT */
  except: OverviewTipper[] | null;
};

export type OverviewEstimate = { tipper: OverviewTipper; value: number; dead: boolean; points: number | null };

export type OverviewCategory = {
  id: string;
  label: string;
  hint: string;
  points: string;
  decided: boolean;
  picks: OverviewPick[];
  estimates: OverviewEstimate[];
  actual: number | null;
  avg: number | null;
  median: number | null;
};

export type BonusOverview = { visible: boolean; lockAt: number | null; tipperCount: number; categories: OverviewCategory[]; meId?: string };

export async function getBonusOverview(): Promise<BonusOverview> {
  const [user, matches, players, board, { tips: rawTips, stats }] = await Promise.all([
    getCurrentUser(), getMatches(), getPlayers(), getLeaderboard(), getBonusTipsAndStats(),
  ]);
  const tippers: OverviewTipper[] = board.map((r) => ({ user_id: r.user_id, name: r.display_name, avatar_url: r.avatar_url }));
  const tips = isSupabaseConfigured ? rawTips : demoBonusTips(tippers, players);
  const lockAt = bonusLockTime(matches);
  const visible = !isSupabaseConfigured || (lockAt !== null && Date.now() >= lockAt);
  if (!visible) return { visible, lockAt, tipperCount: tippers.length, categories: [], meId: user?.id };

  const byUser = new Map(tippers.map((t) => [t.user_id, t]));
  const byPlayer = new Map(players.map((p) => [p.id, p]));
  const state = tournamentState(matches);
  const statuses = Object.fromEntries(BONUS_CATEGORIES.map((c) => [c.id, categoryStatus(c, state, players, stats)]));
  const points = bonusPoints(tips, statuses);

  const categories = BONUS_CATEGORIES.map((c): OverviewCategory => {
    const st = statuses[c.id];
    const catTips = tips.filter((t) => t.category === c.id && byUser.has(t.user_id));
    const base = {
      id: c.id, label: c.label, hint: c.hint, decided: st.decided,
      points: c.kind === "estimate" ? `bis ${c.exactPoints ?? c.points} Punkte` : c.picks > 1 ? `je ${c.points} Punkte` : `${c.points} Punkte`,
      picks: [] as OverviewPick[], estimates: [] as OverviewEstimate[], actual: st.actual, avg: null as number | null, median: null as number | null,
    };
    if (c.kind === "estimate") {
      const valid = catTips.filter((t) => t.number_value !== null);
      const values = valid.map((t) => t.number_value!);
      base.estimates = valid
        .map((t) => ({
          tipper: byUser.get(t.user_id)!, value: t.number_value!,
          dead: st.decided ? (points.get(t.user_id)?.[c.id] ?? 0) === 0 : estimateDead(t.number_value!, values, st.actual),
          points: st.decided ? points.get(t.user_id)?.[c.id] ?? 0 : null,
        }))
        .sort((a, b) => b.value - a.value);
      if (values.length) {
        const s = [...values].sort((a, b) => a - b);
        base.avg = values.reduce((x, y) => x + y, 0) / values.length;
        base.median = s.length % 2 ? s[(s.length - 1) / 2] : (s[s.length / 2 - 1] + s[s.length / 2]) / 2;
      }
      return base;
    }
    const counts = new Map<number, string[]>();
    catTips.forEach((t) => t.player_ids.forEach((id) => counts.set(id, [...(counts.get(id) ?? []), t.user_id])));
    const voters = new Set(catTips.map((t) => t.user_id));
    base.picks = [...counts]
      .filter(([id]) => byPlayer.has(id))
      .map(([id, users]) => {
        const p = byPlayer.get(id)!;
        const set = new Set(users);
        const except = users.length > voters.size / 2 && users.length >= 4
          ? tippers.filter((t) => voters.has(t.user_id) && !set.has(t.user_id)) : null;
        return {
          player: p, state: pickState(c, id, state, st, players), except,
          tippers: tippers.filter((t) => set.has(t.user_id)),
        };
      })
      .sort((a, b) => b.tippers.length - a.tippers.length || (a.player.world_rank ?? 9999) - (b.player.world_rank ?? 9999));
    return base;
  });

  return { visible, lockAt, tipperCount: tippers.length, categories, meId: user?.id };
}

/** Demo: Beispiel-Bonustipps für die Demo-Tipper */
function demoBonusTips(tippers: OverviewTipper[], players: Player[]): BonusTip[] {
  const out: BonusTip[] = [];
  tippers.forEach((t, i) => BONUS_CATEGORIES.forEach((c, ci) => {
    if (c.kind === "estimate") {
      out.push({ user_id: t.user_id, category: c.id, player_ids: [], number_value: c.stat === "total_180s" ? 900 + ((i * 53 + 17) % 320) : (i * 5) % 4 });
      return;
    }
    const pool = eligiblePlayers(players, c.filter);
    if (!pool.length) return;
    const ids = new Set<number>();
    for (let k = 0; ids.size < Math.min(c.picks, pool.length) && k < 20; k++) ids.add(pool[((i % 3) * k + k + ci + (i > 5 ? i : 0)) % pool.length].id);
    out.push({ user_id: t.user_id, category: c.id, player_ids: [...ids], number_value: null });
  }));
  return out;
}
