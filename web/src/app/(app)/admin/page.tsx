import { redirect } from "next/navigation";
import { AdminPanel, type AdminMatch } from "@/components/AdminPanel";
import type { AdminUser } from "@/app/admin-actions";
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
        <h1 className="page-title">Admin (Demo)</h1>
        <AdminPanel players={dp} rounds={[{ id: "r1", name: "1. Runde", sets_to_win: 3 }]}
          stats={{ total_180s: null, total_9darters: null, worst_avg_r1: null, worst_avg_r1_lead: null }} users={[]} usersError={null} meId="demo-me"
          matches={dm.map((m, i) => ({ id: m.id, round_id: m.round.id, bracket_pos: i + 1, player1_id: m.p1?.id ?? null,
            player2_id: m.p2?.id ?? null, scheduled_at: m.scheduled_at, status: m.status, score1: m.score1, score2: m.score2 }))} />
      </>
    );
  }
  if (!user.isAdmin) {
    return (
      <div className="card mt-2 text-center">
        <span className="font-medium">Kein Zugriff</span>
        <p className="meta mt-1">Der Admin-Bereich ist nur für Admins sichtbar</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [players, rounds, matches, stats, users] = await Promise.all([
    supabase.from("players").select("*").order("world_rank", { ascending: true, nullsFirst: false }),
    supabase.from("rounds").select("*").order("sort_order"),
    supabase.from("matches").select("id, round_id, bracket_pos, player1_id, player2_id, scheduled_at, status, score1, score2")
      .order("scheduled_at", { ascending: true, nullsFirst: false }),
    supabase.from("tournament_stats").select("key, value"),
    supabase.rpc("admin_list_users"),
  ]);
  const statMap = Object.fromEntries((stats.data ?? []).map((s) => [s.key, s.value as number | null]));

  return (
    <>
      <h1 className="page-title">Admin</h1>
      <AdminPanel
        players={(players.data ?? []) as Player[]}
        rounds={(rounds.data ?? []) as Round[]}
        matches={(matches.data ?? []) as AdminMatch[]}
        users={(users.data ?? []) as AdminUser[]}
        usersError={users.error ? "Tipper-Liste nicht verfügbar – bitte supabase/06_admin_users.sql ausführen." : null}
        meId={user.id}
        stats={{ total_180s: statMap.total_180s ?? null, total_9darters: statMap.total_9darters ?? null, worst_avg_r1: statMap.worst_avg_r1 ?? null, worst_avg_r1_lead: statMap.worst_avg_r1_lead ?? null }}
      />
    </>
  );
}
