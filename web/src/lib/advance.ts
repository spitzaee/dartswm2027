import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";

/* ---------- Sieger rückt automatisch in die nächste Runde ---------- */
const NEXT_ROUND: Record<string, string> = { r1: "r2", r2: "r3", r3: "r4", r4: "qf", qf: "sf", sf: "f" };

/**
 * Sicherheitsnetz: Fehlt ein Sieger im Folgespiel (z. B. weil ein Abruf mittendrin abgebrochen ist), wird er nachgetragen.
 * Bereits besetzte Plätze bleiben unberührt.
 */
export async function healBracket(supabase: SupabaseClient): Promise<number> {
  const { data } = await supabase.from("matches").select("id, round_id, bracket_pos, status, player1_id, player2_id");
  const rows = (data ?? []) as { id: number; round_id: string; bracket_pos: number; status: string; player1_id: number | null; player2_id: number | null }[];
  const byKey = new Map(rows.map((m) => [`${m.round_id}:${m.bracket_pos}`, m]));
  let fixed = 0;
  for (const m of rows) {
    const next = NEXT_ROUND[m.round_id];
    if (!next || m.status !== "finished") continue;
    const nm = byKey.get(`${next}:${Math.ceil(m.bracket_pos / 2)}`);
    if (nm && (nm.status !== "scheduled" || (m.bracket_pos % 2 === 1 ? nm.player1_id : nm.player2_id) !== null)) continue;
    if ((await advanceWinner(supabase, m.id)) === null) fixed++;
  }
  return fixed;
}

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
