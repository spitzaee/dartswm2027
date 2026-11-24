import { redirect } from "next/navigation";
import { AdminPanel, type AdminMatch } from "@/components/AdminPanel";
import { getCurrentUser } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { Player, Round } from "@/lib/types";

export default async function AdminPage() {
  const user = await getCurrentUser();
  if (!user) redirect("/login");
  if (!isSupabaseConfigured || !user.isAdmin) {
    return (
      <div className="card mt-2 text-center">
        <b>Kein Zugriff</b>
        <p className="mt-1 text-sm text-muted">Der Admin-Bereich ist nur für Admins sichtbar.</p>
      </div>
    );
  }

  const supabase = await createClient();
  const [players, rounds, matches] = await Promise.all([
    supabase.from("players").select("*").order("world_rank", { ascending: true, nullsFirst: false }),
    supabase.from("rounds").select("*").order("sort_order"),
    supabase.from("matches").select("id, round_id, bracket_pos, player1_id, player2_id, scheduled_at, status, score1, score2")
      .order("scheduled_at", { ascending: true, nullsFirst: false }),
  ]);

  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">🛠️ Admin</h2>
      <AdminPanel
        players={(players.data ?? []) as Player[]}
        rounds={(rounds.data ?? []) as Round[]}
        matches={(matches.data ?? []) as AdminMatch[]}
      />
    </>
  );
}
