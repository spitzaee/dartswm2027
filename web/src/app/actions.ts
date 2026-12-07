"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";
import { BONUS_CATEGORIES, isEligible } from "@/lib/bonus";
import type { Player } from "@/lib/types";

export type SaveResult = { ok: true; warning?: string; message?: string } | { ok: false; error: string };

export async function saveTip(matchId: number, score1: number, score2: number): Promise<SaveResult> {
  if (!isSupabaseConfigured) return { ok: true }; // Demo-Modus

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "Bitte neu anmelden." };

  // Tippschluss und gültige Ergebnisse prüft die Datenbank (RLS + Trigger)
  const { error } = await supabase
    .from("tips")
    .upsert({ user_id: data.user.id, match_id: matchId, score1, score2 }, { onConflict: "user_id,match_id" });

  if (error) {
    const locked = error.code === "42501" || /row-level security/i.test(error.message);
    return { ok: false, error: locked ? "Tippschluss ist vorbei – Tipp nicht gespeichert." : error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function saveBonusTip(
  categoryId: string, playerIds: number[], numberValue: number | null,
): Promise<SaveResult> {
  const cat = BONUS_CATEGORIES.find((c) => c.id === categoryId);
  if (!cat) return { ok: false, error: "Unbekannte Kategorie." };
  const ids = [...new Set(playerIds)];
  if (ids.length > cat.picks) return { ok: false, error: `Maximal ${cat.picks} Spieler.` };
  if (cat.kind === "estimate" && numberValue !== null && (!Number.isInteger(numberValue) || numberValue < 0 || numberValue > 9999)) {
    return { ok: false, error: "Bitte eine ganze Zahl zwischen 0 und 9999." };
  }
  if (!isSupabaseConfigured) return { ok: true }; // Demo-Modus

  const supabase = await createClient();
  const { data } = await supabase.auth.getUser();
  if (!data.user) return { ok: false, error: "Bitte neu anmelden." };

  if (ids.length) {
    const { data: players } = await supabase.from("players").select("*").in("id", ids);
    if ((players ?? []).length !== ids.length || !(players as Player[]).every((p) => isEligible(p, cat.filter))) {
      return { ok: false, error: "Dieser Spieler ist für diese Kategorie nicht wählbar." };
    }
  }

  // Tippschluss prüft die Datenbank (RLS: Beginn des ersten WM-Spiels)
  const { error } = await supabase.from("bonus_tips").upsert(
    { user_id: data.user.id, category: cat.id, player_ids: ids, number_value: cat.kind === "estimate" ? numberValue : null,
      updated_at: new Date().toISOString() },
    { onConflict: "user_id,category" },
  );
  if (error) {
    const locked = error.code === "42501" || /row-level security/i.test(error.message);
    return { ok: false, error: locked ? "Bonustipps sind bereits gesperrt." : error.message };
  }
  revalidatePath("/", "layout");
  return { ok: true };
}

export async function signOut() {
  if (!isSupabaseConfigured) return;
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}
