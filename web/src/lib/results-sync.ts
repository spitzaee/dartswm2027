import "server-only";
import type { SupabaseClient } from "@supabase/supabase-js";
import { advanceWinner, healBracket } from "./advance";
import { planSessions } from "./schedule";

/**
 * Holt Spielstände und Endergebnisse von Bzzoiro Sports Data (BSD) und trägt sie ein.
 * - Nur Spiele, deren Session schon begonnen hat und die noch nicht beendet sind.
 * - Von Hand eingetragene Ergebnisse (result_source = 'manual') werden nie überschrieben.
 * - Trägt ab Runde 2 den Session-Beginn (= Tippschluss) ein, sobald die Paarung feststeht und die Quelle
 *   einen echten Termin hat. Vorhandene Termine werden nie geändert.
 * - Läuft gerade keine Session, wird die API höchstens einmal pro Stunde und nur für fehlende Termine abgefragt
 *   (Kontingent: 100 Abrufe pro Tag).
 */

const BASE = "https://sports.bzzoiro.com/darts/api/v2";

type BzPlayer = { id: number; name: string; short_name?: string | null; country_code?: string | null };
type BzMatch = {
  id: number;
  tournament?: { id: number; name: string } | null;
  player1: BzPlayer | null;
  player2: BzPlayer | null;
  match_date: string | null;
  status: string;
  round_name?: string | null;
  player1_sets: number | null;
  player2_sets: number | null;
  winner_id?: number | null;
};
type Page<T> = { count: number; next: string | null; results: T[] };

type OurMatch = {
  id: number; round_id: string; status: string; score1: number | null; score2: number | null;
  scheduled_at: string | null; result_source: string | null; ext_id: number | null;
  round: { sets_to_win: number } | null;
  p1: { name: string } | null; p2: { name: string } | null;
};

export type SyncReport = {
  ok: boolean;
  error?: string;
  skipped?: string;
  candidates: number;
  apiMatches: number;
  updated: string[];
  scheduled: string[];
  notFound: string[];
  warnings: string[];
};

class BzError extends Error {}

async function bz<T>(path: string, token: string): Promise<T> {
  const url = path.startsWith("http") ? path : `${BASE}${path}`;
  const res = await fetch(url, { headers: { Authorization: `Token ${token}` }, cache: "no-store" });
  if (res.status === 401) throw new BzError("Bzzoiro-Token ungültig oder fehlt.");
  if (res.status === 402) throw new BzError("Bzzoiro: Für Darts ist das Sports-Addon nötig (Gratis-Kontingent nicht verfügbar).");
  if (res.status === 429) {
    const body = await res.json().catch(() => ({}));
    throw new BzError(body?.code === "taster_exhausted"
      ? "Bzzoiro: Gratis-Kontingent für heute aufgebraucht (Reset um 1:00 Uhr)."
      : "Bzzoiro: zu viele Abrufe, bitte kurz warten.");
  }
  if (!res.ok) throw new BzError(`Bzzoiro antwortet mit Fehler ${res.status}.`);
  return res.json() as Promise<T>;
}

/** Turnier-ID der PDC-WM 26/27 bei Bzzoiro (geprüft am 7.12.2026); per Umgebungsvariable änderbar. */
function tournamentId(): number {
  const fixed = Number(process.env.BZZOIRO_TOURNAMENT_ID);
  return Number.isInteger(fixed) && fixed > 0 ? fixed : 213;
}

/** Bzzoiro-Spieler passt zu unserem Namen – voller Name oder Kurzform ("Owen R." für "Rob Owen"). */
const fits = (p: BzPlayer | null, ours: string) =>
  !!p && (sameName(p.name, ours) || (!!p.short_name && sameName(p.short_name, ours)));

/** Nur der Nachname stimmt ("Frederick Krueger" / "Fred Krueger") – zählt nur, wenn der Gegner sicher passt. */
const lastWord = (s: string) => norm(s).split(" ").pop() ?? "";
const surnameFits = (p: BzPlayer | null, ours: string) => !!p && lastWord(p.name) === lastWord(ours);
export const pairFits = (t: BzMatch, a: string, b: string) =>
  (fits(t.player1, a) && fits(t.player2, b)) ||
  (fits(t.player1, a) && surnameFits(t.player2, b)) ||
  (surnameFits(t.player1, a) && fits(t.player2, b));

/* ---------- Namensabgleich ---------- */
const norm = (s: string) => s
  .replace(/[łŁ]/g, "l").replace(/[øØ]/g, "o").replace(/ß/g, "ss")
  .normalize("NFKD").replace(/[̀-ͯ]/g, "")
  .toLowerCase().replace(/[^a-z ]+/g, " ").replace(/\s+/g, " ").trim();

export function sameName(a: string, b: string): boolean {
  const x = norm(a), y = norm(b);
  if (!x || !y) return false;
  if (x === y) return true;
  const tx = x.split(" "), ty = y.split(" ");
  // gleiche Wörter in anderer Reihenfolge oder ein zusätzlicher Vorname
  const [small, big] = tx.length <= ty.length ? [tx, ty] : [ty, tx];
  if (small.length >= 2 && small.every((w) => big.includes(w))) return true;
  // Kurzform "Littler L" / "L Littler" / "van Gerwen M" gegen den vollen Namen
  return initialForm(tx, ty) || initialForm(ty, tx);
}

function initialForm(short: string[], full: string[]): boolean {
  const i = short.findIndex((w) => w.length === 1);
  if (i < 0 || full.length < 2) return false;
  const surname = short.filter((_, k) => k !== i).join(" ");
  return ` ${full.slice(1).join(" ")}`.endsWith(` ${surname}`) && full[0][0] === short[i];
}

const label = (m: OurMatch) => `${m.p1?.name ?? "?"} – ${m.p2?.name ?? "?"}`;
const isoDay = (d: Date) => d.toISOString().slice(0, 10);

/**
 * maxAgeHours: nur Spiele, deren Session höchstens so lange her ist. Automatisch 12 h,
 * damit ein hängendes Spiel nicht die ganze Nacht Abrufe verbraucht; der Admin-Knopf schaut 3 Tage zurück.
 */
export async function syncResults(supabase: SupabaseClient, maxAgeHours = 12, auto = false): Promise<SyncReport> {
  const report: SyncReport = { ok: true, candidates: 0, apiMatches: 0, updated: [], scheduled: [], notFound: [], warnings: [] };
  await healBracket(supabase);
  const token = process.env.BZZOIRO_TOKEN;
  if (!token) return { ...report, ok: false, error: "BZZOIRO_TOKEN ist nicht hinterlegt." };

  const { data, error } = await supabase.from("matches")
    .select("id, round_id, status, score1, score2, scheduled_at, result_source, ext_id, round:rounds(sets_to_win), p1:players!matches_player1_id_fkey(name), p2:players!matches_player2_id_fkey(name)")
    .in("status", ["scheduled", "live"])
    .not("player1_id", "is", null).not("player2_id", "is", null)
    .not("scheduled_at", "is", null)
    .lte("scheduled_at", new Date().toISOString())
    .gte("scheduled_at", new Date(Date.now() - maxAgeHours * 3_600_000).toISOString());
  if (error) {
    return { ...report, ok: false, error: /result_source|ext_id/.test(error.message)
      ? "Spalten fehlen – bitte supabase/09_auto_results.sql ausführen." : error.message };
  }
  const ours = (data as unknown as OurMatch[]).filter((m) => m.result_source !== "manual");
  report.candidates = ours.length;

  // Paarung steht fest, aber noch kein Termin → ohne Termin kann niemand tippen
  const { data: untimedData } = await supabase.from("matches")
    .select("id, round_id, p1:players!matches_player1_id_fkey(name), p2:players!matches_player2_id_fkey(name)")
    .eq("status", "scheduled").is("scheduled_at", null)
    .not("player1_id", "is", null).not("player2_id", "is", null);
  const untimed = (untimedData ?? []) as unknown as OurMatch[];

  // Kontingent schonen: alle 10 Minuten nur während einer Session, sonst einmal pro Stunde
  const recent = ours.some((m) => Date.now() - Date.parse(m.scheduled_at!) < 6 * 3_600_000);
  if (!ours.length && !untimed.length) return { ...report, skipped: "Gerade gibt es keine offenen Spiele, deren Session schon begonnen hat." };
  if (auto && !recent && new Date().getUTCMinutes() >= 10) return { ...report, skipped: "Keine laufende Session – nächster Abruf zur vollen Stunde." };

  try {
    const tid = tournamentId();
    const earliest = new Date(Math.min(Date.now(), ...ours.map((m) => Date.parse(m.scheduled_at!))));
    const from = isoDay(new Date(earliest.getTime() - 86_400_000));
    const to = isoDay(new Date(Date.now() + (untimed.length ? 21 : 1) * 86_400_000));

    const theirs: BzMatch[] = [];
    let next: string | null = `/matches/?tournament=${tid}&date_from=${from}&date_to=${to}&limit=200`;
    for (let i = 0; next && i < 5; i++) {
      const page: Page<BzMatch> = await bz<Page<BzMatch>>(next, token);
      theirs.push(...page.results);
      next = page.next;
    }
    report.apiMatches = theirs.length;

    await fillSchedule(supabase, untimed, theirs, report);

    for (const m of ours) {
      if (!m.p1 || !m.p2) continue;
      const a = m.p1.name, b = m.p2.name;
      const straight = (t: BzMatch) => pairFits(t, a, b);
      const crossed = (t: BzMatch) => pairFits(t, b, a);
      const hit = theirs.find((t) => m.ext_id && t.id === m.ext_id)
        ?? theirs.find((t) => straight(t) || crossed(t));
      if (!hit) { report.notFound.push(label(m)); continue; }

      const flipped = !straight(hit) && crossed(hit);
      const s1 = flipped ? hit.player2_sets : hit.player1_sets;
      const s2 = flipped ? hit.player1_sets : hit.player2_sets;

      let status: "live" | "finished" | null = null;
      if (hit.status === "live") status = "live";
      else if (hit.status === "finished") status = "finished";
      else if (hit.status === "walkover" || hit.status === "cancelled") {
        report.warnings.push(`${label(m)}: laut Bzzoiro „${hit.status}“ – bitte von Hand eintragen.`);
        continue;
      }
      if (!status) {
        if (m.ext_id !== hit.id) await supabase.from("matches").update({ ext_id: hit.id }).eq("id", m.id);
        continue;
      }

      if (status === "finished") {
        const w = m.round?.sets_to_win;
        const x = s1 ?? -1, y = s2 ?? -1;
        const valid = w !== undefined && ((x === w && y >= 0 && y < w) || (y === w && x >= 0 && x < w));
        if (!valid) {
          report.warnings.push(`${label(m)}: Ergebnis ${s1 ?? "?"}:${s2 ?? "?"} passt nicht zur Runde – nicht eingetragen.`);
          continue;
        }
      }
      if (m.status === status && m.score1 === s1 && m.score2 === s2 && m.ext_id === hit.id) continue;

      const { error: upErr } = await supabase.from("matches").update({
        status, score1: s1, score2: s2, result_source: "auto", ext_id: hit.id, updated_at: new Date().toISOString(),
      }).eq("id", m.id).or("result_source.is.null,result_source.neq.manual");
      if (upErr) { report.warnings.push(`${label(m)}: ${upErr.message}`); continue; }
      report.updated.push(`${label(m)} ${s1 ?? 0}:${s2 ?? 0}${status === "live" ? " (live)" : ""}`);

      if (status === "finished") {
        const warn = await advanceWinner(supabase, m.id);
        if (warn) report.warnings.push(`${label(m)}: ${warn}`);
      }
    }
  } catch (e) {
    if (e instanceof BzError) return { ...report, ok: false, error: e.message };
    throw e;
  }
  return report;
}

/** Fehlende Termine eintragen – nur, wo noch keiner steht. */
async function fillSchedule(supabase: SupabaseClient, untimed: OurMatch[], theirs: BzMatch[], report: SyncReport) {
  const found = new Map(untimed.map((m) => [m.id, m.p1 && m.p2
    ? theirs.find((t) => pairFits(t, m.p1!.name, m.p2!.name) || pairFits(t, m.p2!.name, m.p1!.name)) : undefined]));
  const plan = planSessions(
    untimed.map((m) => ({ id: m.id, round_id: m.round_id, match_date: found.get(m.id)?.match_date ?? null })),
    theirs.map((t) => t.match_date),
  );
  for (const m of untimed) {
    const start = plan.get(m.id);
    if (!start) { report.warnings.push(`${label(m)}: noch kein Termin bekannt`); continue; }
    if (Date.parse(start) <= Date.now()) { report.warnings.push(`${label(m)}: Termin liegt schon in der Vergangenheit – bitte von Hand eintragen`); continue; }
    // Reihenfolge innerhalb der Session: Minuten seit Turnierstart (wird nur zum Sortieren verwendet)
    const date = found.get(m.id)?.match_date;
    const order = date ? { match_no: Math.round((Date.parse(date) - Date.parse("2026-12-11T00:00:00Z")) / 60_000) } : {};
    const { error } = await supabase.from("matches").update({ scheduled_at: start, ...order })
      .eq("id", m.id).is("scheduled_at", null);
    if (error) report.warnings.push(`${label(m)}: ${error.message}`);
    else report.scheduled.push(label(m));
  }
}

/** Kurze deutsche Zusammenfassung für den Admin: Hauptmeldung plus Hinweise. */
export function describeReport(r: SyncReport): { message: string; warning?: string } {
  if (r.error) return { message: r.error };
  if (r.skipped) return { message: r.skipped };
  const message = [
    r.updated.length ? `Aktualisiert: ${r.updated.join(", ")}` : "Keine neuen Ergebnisse.",
    ...(r.scheduled.length ? [`Termin eingetragen: ${r.scheduled.join(", ")}`] : []),
  ].join(" · ");
  const hints = [
    ...(r.notFound.length ? [`Bei Bzzoiro (noch) nicht gefunden: ${r.notFound.join(", ")}`] : []),
    ...r.warnings,
  ];
  return hints.length ? { message, warning: hints.join(" · ") } : { message };
}
