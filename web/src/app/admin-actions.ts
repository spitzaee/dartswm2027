"use server";
import { revalidatePath } from "next/cache";
import { getCurrentUser } from "@/lib/data";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import type { MatchStatus } from "@/lib/types";
import type { SaveResult } from "./actions";
import { advanceWinner } from "@/lib/advance";
import { describeReport, syncResults } from "@/lib/results-sync";

async function adminClient() {
  if (!isSupabaseConfigured) throw new Error("Im Demo-Modus nicht verfügbar.");
  const user = await getCurrentUser();
  if (!user?.isAdmin) throw new Error("Nur für Admins.");
  return createClient();
}

function done(error: { message: string } | null): SaveResult {
  if (error) return { ok: false, error: error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export type PlayerInput = {
  name: string; nickname: string; country_code: string; world_rank: number | null; photo_url: string; is_debutant: boolean; is_female: boolean;
};

export async function setPlayerDebutant(id: number, is_debutant: boolean): Promise<SaveResult> {
  const supabase = await adminClient();
  return done((await supabase.from("players").update({ is_debutant }).eq("id", id)).error);
}

export async function setPlayerFemale(id: number, is_female: boolean): Promise<SaveResult> {
  const supabase = await adminClient();
  return done((await supabase.from("players").update({ is_female }).eq("id", id)).error);
}

export async function setStat(key: "total_180s" | "total_9darters" | "worst_avg_r1" | "worst_avg_r1_lead", value: number | null): Promise<SaveResult> {
  if (value !== null && (!Number.isInteger(value) || value < 0)) return { ok: false, error: "Ungültige Zahl." };
  const supabase = await adminClient();
  return done((await supabase.from("tournament_stats")
    .update({ value, updated_at: new Date().toISOString() }).eq("key", key)).error);
}

export async function addPlayer(p: PlayerInput): Promise<SaveResult> {
  if (p.name.trim().length < 3) return { ok: false, error: "Name fehlt." };
  const supabase = await adminClient();
  const { error } = await supabase.from("players").insert({
    name: p.name.trim(),
    nickname: p.nickname.trim() || null,
    country_code: p.country_code.trim().toUpperCase() || null,
    world_rank: p.world_rank,
    photo_url: p.photo_url.trim() || null,
    is_debutant: p.is_debutant,
    is_female: p.is_female,
  });
  return done(error);
}

export async function deletePlayer(id: number): Promise<SaveResult> {
  const supabase = await adminClient();
  return done((await supabase.from("players").delete().eq("id", id)).error);
}

export type MatchInput = {
  round_id: string; bracket_pos: number; player1_id: number | null; player2_id: number | null; scheduled_at: string | null;
};

export async function addMatch(m: MatchInput): Promise<SaveResult> {
  if (m.player1_id && m.player1_id === m.player2_id) return { ok: false, error: "Zweimal derselbe Spieler." };
  const supabase = await adminClient();
  return done((await supabase.from("matches").insert(m)).error);
}

export async function updateMatch(
  id: number,
  u: { status: MatchStatus; score1: number | null; score2: number | null; scheduled_at: string | null },
): Promise<SaveResult> {
  const supabase = await adminClient();
  if (u.status === "finished") {
    const { data } = await supabase.from("matches").select("round:rounds(sets_to_win)").eq("id", id).single();
    const w = (data?.round as unknown as { sets_to_win: number } | null)?.sets_to_win;
    const a = u.score1 ?? -1, b = u.score2 ?? -1;
    const valid = w !== undefined && ((a === w && b >= 0 && b < w) || (b === w && a >= 0 && a < w));
    if (!valid) return { ok: false, error: `Ungültiges Endergebnis – einer muss ${w} Sets haben.` };
  }
  // Von Hand gesetzt → der automatische Abruf lässt das Spiel in Ruhe.
  // Komplett zurückgesetzt (geplant, ohne Ergebnis) → wieder frei für den Abruf.
  const untouched = u.status === "scheduled" && u.score1 === null && u.score2 === null;
  const { error } = await supabase.from("matches").update({
    ...u, result_source: untouched ? null : "manual", updated_at: new Date().toISOString(),
  }).eq("id", id);
  if (error) return { ok: false, error: /result_source/.test(error.message)
    ? "Spalte fehlt – bitte supabase/09_auto_results.sql ausführen." : error.message };
  const warning = await advanceWinner(supabase, id);
  revalidatePath("/", "layout");
  return warning ? { ok: true, warning } : { ok: true };
}

/** Admin-Knopf „Ergebnisse holen“ */
export async function fetchResults(): Promise<SaveResult> {
  const supabase = await adminClient();
  const r = await syncResults(supabase, 72);
  if (!r.ok) return { ok: false, error: describeReport(r).message };
  if (r.updated.length || r.scheduled.length) revalidatePath("/", "layout");
  return { ok: true, ...describeReport(r) };
}

export async function deleteMatch(id: number): Promise<SaveResult> {
  const supabase = await adminClient();
  return done((await supabase.from("matches").delete().eq("id", id)).error);
}

/* ---------- Tipper verwalten ---------- */
export type AdminUser = {
  id: string; email: string; display_name: string; avatar_url: string | null; is_admin: boolean;
  created_at: string; last_sign_in_at: string | null; tip_count: number; bonus_count: number;
};

export async function deleteTipper(id: string): Promise<SaveResult> {
  const supabase = await adminClient();
  const { error } = await supabase.rpc("admin_delete_user", { target: id });
  if (error) return { ok: false, error: /does not exist|Could not find/i.test(error.message)
    ? "Funktion fehlt – bitte supabase/06_admin_users.sql ausführen." : error.message };
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function updatePlayer(
  id: number, u: { name: string; nickname: string; country_code: string; world_rank: number | null },
): Promise<SaveResult> {
  if (u.name.trim().length < 3) return { ok: false, error: "Name fehlt." };
  if (u.world_rank !== null && (!Number.isInteger(u.world_rank) || u.world_rank < 1)) return { ok: false, error: "Ungültiger Weltranglistenplatz." };
  const supabase = await adminClient();
  return done((await supabase.from("players").update({
    name: u.name.trim(),
    nickname: u.nickname.trim() || null,
    country_code: u.country_code.trim().toUpperCase() || null,
    world_rank: u.world_rank,
  }).eq("id", id)).error);
}
