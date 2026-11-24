"use server";
import { revalidatePath } from "next/cache";
import { createClient } from "@/lib/supabase/server";
import { isSupabaseConfigured } from "@/lib/supabase/config";

export type SaveResult = { ok: true } | { ok: false; error: string };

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

export async function signOut() {
  if (!isSupabaseConfigured) return;
  const supabase = await createClient();
  await supabase.auth.signOut();
  revalidatePath("/", "layout");
}
