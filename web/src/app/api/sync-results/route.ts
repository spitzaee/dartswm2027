import { createClient } from "@supabase/supabase-js";
import { revalidatePath } from "next/cache";
import { SUPABASE_URL } from "@/lib/supabase/config";
import { syncResults } from "@/lib/results-sync";

/**
 * Automatischer Ergebnis-Abruf, aufgerufen alle 10 Minuten von der Supabase-Zeitsteuerung
 * (supabase/10_auto_cron.sql). Geschützt durch CRON_SECRET im Authorization-Header.
 * Schreibt mit dem Service-Schlüssel, weil hier kein angemeldeter Admin dahintersteht.
 */
export async function GET(request: Request) {
  const secret = process.env.CRON_SECRET;
  if (!secret || request.headers.get("authorization") !== `Bearer ${secret}`) {
    return Response.json({ ok: false, error: "unauthorized" }, { status: 401 });
  }
  const serviceKey = process.env.SUPABASE_SERVICE_ROLE_KEY;
  if (!serviceKey) return Response.json({ ok: false, error: "SUPABASE_SERVICE_ROLE_KEY fehlt" }, { status: 500 });

  const supabase = createClient(SUPABASE_URL, serviceKey, { auth: { persistSession: false } });
  const report = await syncResults(supabase, 12, true);
  if (report.updated.length || report.scheduled.length) revalidatePath("/", "layout");
  return Response.json(report, { status: report.ok ? 200 : 502 });
}
