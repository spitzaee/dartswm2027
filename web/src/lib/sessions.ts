import type { MatchView } from "./types";

export type Session = { start: number; matches: MatchView[] };

/** Abstand, ab dem ein neuer Spielblock (Session) beginnt – Nachmittag und Abend liegen weiter auseinander */
const GAP_MS = 2 * 60 * 60_000;

/** Spiele mit Termin nach Startzeit sortiert in Sessions (Nachmittag / Abend) aufteilen */
export function groupSessions(matches: MatchView[]): Session[] {
  const timed = matches
    .filter((m) => m.scheduled_at)
    .map((m) => ({ m, t: new Date(m.scheduled_at!).getTime() }))
    .sort((a, b) => a.t - b.t || (a.m.match_no ?? 999) - (b.m.match_no ?? 999));
  const sessions: Session[] = [];
  let last = -Infinity;
  for (const { m, t } of timed) {
    if (t - last > GAP_MS || !sessions.length) sessions.push({ start: t, matches: [] });
    sessions[sessions.length - 1].matches.push(m);
    last = t;
  }
  return sessions;
}

/** Aktive Session: die zuletzt gestartete, solange noch Spiele offen sind oder der Start unter 12 h her ist; sonst die nächste */
export function activeSession(matches: MatchView[], now = Date.now()): Session | null {
  const sessions = groupSessions(matches);
  const started = sessions.filter((s) => s.start <= now);
  const recent = started[started.length - 1];
  const running = recent?.matches.some((m) => m.status !== "finished");
  if (recent && (running || now - recent.start < 12 * 60 * 60_000)) return recent;
  return sessions.find((s) => s.start > now) ?? recent ?? null;
}
