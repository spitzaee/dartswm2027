/* =====================================================================
   Offizieller Session-Plan ab Runde 2 (Quelle: Wikipedia/PDC, Stand 18.12.2026).
   Nachmittag 12:30 GMT, Abend 19:00 GMT. Tippschluss je Spiel = Session-Beginn.
   ===================================================================== */

const days = (month: string, list: number[]) =>
  list.flatMap((d) => ["12:30", "19:00"].map((t) => `${month}-${String(d).padStart(2, "0")}T${t}:00.000Z`));

export const ROUND_SESSIONS: Record<string, string[]> = {
  r2: days("2026-12", [20, 21, 22, 23]),
  r3: days("2026-12", [27, 28, 29]),
  r4: ["2026-12-29T19:00:00.000Z", ...days("2026-12", [30])],
  qf: days("2027-01", [1]),
  sf: ["2027-01-02T19:00:00.000Z"],
  f: ["2027-01-03T19:00:00.000Z"],
};

/** Höchstzahl Spiele je Session – mehr heißt: Die Quelle hat nur Platzhalter-Termine */
const MAX_PER_SESSION: Record<string, number> = { r2: 4, r3: 3, r4: 3, qf: 2, sf: 2, f: 1 };

/** Ungefähre Anwurfzeit eines Spiels → Beginn seiner Session (null = passt nicht zum Spielplan der Runde) */
export function sessionStart(roundId: string, matchDate: string): string | null {
  const t = new Date(matchDate);
  if (Number.isNaN(t.getTime())) return null;
  const iso = t.toISOString();
  const start = `${iso.slice(0, 10)}T${t.getUTCHours() < 17 ? "12:30" : "19:00"}:00.000Z`;
  return ROUND_SESSIONS[roundId]?.includes(start) ? start : null;
}

export type Planned = { id: number; round_id: string; match_date: string | null };

/**
 * Session-Beginn je Spiel. `all` sind die Anwurfzeiten aller Spiele der Quelle: Haben mehrere Spiele
 * exakt dieselbe Zeit, ist das ein Platzhalter (es gibt nur eine Bühne) und wird nicht übernommen.
 * Halbfinale und Finale haben nur eine mögliche Session, dort braucht es keine Quelle.
 */
export function planSessions(open: Planned[], all: (string | null)[]): Map<number, string> {
  const time = (d: string) => new Date(d).getTime();
  const same = new Map<number, number>();
  for (const d of all) if (d) same.set(time(d), (same.get(time(d)) ?? 0) + 1);
  const real = [...same].filter(([, n]) => n === 1).map(([t]) => new Date(t).toISOString());

  const out = new Map<number, string>();
  for (const m of open) {
    const sessions = ROUND_SESSIONS[m.round_id] ?? [];
    if (sessions.length === 1) { out.set(m.id, sessions[0]); continue; }
    if (!m.match_date || (same.get(time(m.match_date)) ?? 0) > 1) continue;
    const start = sessionStart(m.round_id, m.match_date);
    if (!start) continue;
    const inSession = real.filter((d) => sessionStart(m.round_id, d) === start).length;
    if (inSession <= MAX_PER_SESSION[m.round_id]) out.set(m.id, start);
  }
  return out;
}
