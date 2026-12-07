import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/* ---------- Sieger rückt automatisch in die nächste Runde ---------- */
const NEXT_ROUND: Record<string, string> = { r1: "r2", r2: "r3", r3: "r4", r4: "qf", qf: "sf", sf: "f" };

/**
 * Trägt den Sieger in das Folgespiel ein (Position = aufgerundet halbe Position,
 * ungerade Position → Spieler 1, gerade → Spieler 2) und legt das Folgespiel bei Bedarf an.
 * Wird ein Ergebnis zurückgesetzt, wird der Platz im Folgespiel wieder frei.
 */
export async function advanceWinner(supabase: SupabaseClient, id: number): Promise<string | null> {
  const { data: m } = await supabase.from("matches")
    .select("round_id, bracket_pos, status, score1, score2, player1_id, player2_id").eq("id", id).single();
  if (!m) return null;
  const next = NEXT_ROUND[m.round_id];
  if (!next) return null;

  const pos = Math.ceil(m.bracket_pos / 2);
  const slot = m.bracket_pos % 2 === 1 ? "player1_id" : "player2_id";
  const winner = m.status === "finished" && m.score1 !== null && m.score2 !== null
    ? (m.score1 > m.score2 ? m.player1_id : m.player2_id) : null;

  const { data: nm } = await supabase.from("matches")
    .select("id, status, player1_id, player2_id").eq("round_id", next).eq("bracket_pos", pos).maybeSingle();

  if (!nm) {
    if (!winner) return null;
    const { error } = await supabase.from("matches").insert({ round_id: next, bracket_pos: pos, [slot]: winner });
    return error ? `Folgespiel konnte nicht angelegt werden: ${error.message}` : null;
  }
  if (nm[slot] === winner) return null;
  if (nm.status !== "scheduled") return "Achtung: Das Folgespiel läuft schon oder ist beendet – Spieler dort bitte prüfen.";
  const { error } = await supabase.from("matches").update({ [slot]: winner }).eq("id", nm.id);
  return error ? `Folgespiel konnte nicht aktualisiert werden: ${error.message}` : null;
}
