import { redirect } from "next/navigation";
import { AdminPanel, type AdminMatch } from "@/components/AdminPanel";
import { getCurrentUser } from "@/lib/data";
import { demoMatches, demoPlayers } from "@/lib/demo";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Player, Round } from "@/lib/types";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isSupabaseConfigured) {
    // Demo-Modus: Ansicht mit Beispieldaten (Speichern ist deaktiviert)
    const [dm, dp] = [demoMatches(), demoPlayers()];
    return (
      <>
        <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">🛠️ Admin (Demo)</h2>
        <AdminPanel players={dp} rounds={[{ id: "r1", name: "1. Runde", sets_to_win: 3 }]}
          stats={{ total_180s: null, total_9darters: null, worst_avg_r1: null }}
          matches={dm.map((m, i) => ({ id: m.id, round_id: m.round.id, bracket_pos: i + 1, player1_id: m.p1?.id ?? null,
            player2_id: m.p2?.id ?? null, scheduled_at: m.scheduled_at, status: m.status, score1: m.score1, score2: m.score2 }))} />
      </>
    );
  }
  if (!user.isAdmin) {
    return (
      <div className="card mt-2 text-center">
        <b>Kein Zugriff</b>
        <p className="mt-1 text-sm text-muted">Der Admin-Bereich ist nur für Admins sichtbar.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [players, rounds, matches, stats] = await Promise.all([
    supabase.from("players").select("*").order("world_rank", { ascending: true, nullsFirst: false }),
    supabase.from("rounds").select("*").order("sort_order"),
    supabase.from("matches").select("id, round_id, bracket_pos, player1_id, player2_id, scheduled_at, status, score1, score2")
      .order("scheduled_at", { ascending: true, nullsFirst: false }),
    supabase.from("tournament_stats").select("key, value"),
  ]);
  const statMap = Object.fromEntries((stats.data ?? []).map((s) => [s.key, s.value as number | null]));

  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">🛠️ Admin</h2>
      <AdminPanel
        players={(players.data ?? []) as Player[]}
        rounds={(rounds.data ?? []) as Round[]}
        matches={(matches.data ?? []) as AdminMatch[]}
        stats={{ total_180s: statMap.total_180s ?? null, total_9darters: statMap.total_9darters ?? null, worst_avg_r1: statMap.worst_avg_r1 ?? null }}
      />
    </>
  );
}
