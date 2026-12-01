import type { MatchView, Player } from "./types";

/* =====================================================================
   Turnierbaum: 128 Spieler, 7 Runden. Position p in Runde n speist
   Position ceil(p/2) in Runde n+1 (ungerade → oben, gerade → unten).
   ===================================================================== */

export const BRACKET_ROUNDS = [
  { id: "r1", name: "1. Runde", short: "R1", count: 64, setsToWin: 3 },
  { id: "r2", name: "2. Runde", short: "R2", count: 32, setsToWin: 3 },
  { id: "r3", name: "3. Runde", short: "R3", count: 16, setsToWin: 4 },
  { id: "r4", name: "Achtelfinale", short: "AF", count: 8, setsToWin: 4 },
  { id: "qf", name: "Viertelfinale", short: "VF", count: 4, setsToWin: 5 },
  { id: "sf", name: "Halbfinale", short: "HF", count: 2, setsToWin: 6 },
  { id: "f", name: "Finale", short: "F", count: 1, setsToWin: 7 },
] as const;

export type RoundId = (typeof BRACKET_ROUNDS)[number]["id"];

export type Slot = {
  round: RoundId;
  pos: number;
  match: MatchView | null;          // echtes Spiel (falls schon angelegt)
  p1: Player | null;
  p2: Player | null;
  /** Platzhalter, wenn der Spieler noch nicht feststeht, z. B. "Sieger R1 #3" */
  p1Label: string;
  p2Label: string;
  winnerId: number | null;
};

function winnerOf(m: MatchView | null): number | null {
  if (!m || m.status !== "finished" || !m.p1 || !m.p2 || m.score1 === null || m.score2 === null) return null;
  return m.score1 > m.score2 ? m.p1.id : m.p2.id;
}

/** Baut alle 127 Plätze des Baums – auch für Runden, die noch nicht angelegt sind. */
export function buildBracket(matches: MatchView[]): Record<RoundId, Slot[]> {
  const byKey = new Map(matches.map((m) => [`${m.round.id}:${m.bracket_pos}`, m]));
  const result = {} as Record<RoundId, Slot[]>;
  let prev: Slot[] | null = null;
  let prevShort = "";

  for (const r of BRACKET_ROUNDS) {
    const slots: Slot[] = [];
    for (let pos = 1; pos <= r.count; pos++) {
      const match = byKey.get(`${r.id}:${pos}`) ?? null;
      const feedA = prev?.[2 * pos - 2] ?? null;
      const feedB = prev?.[2 * pos - 1] ?? null;
      const fromFeed = (f: Slot | null) =>
        f && f.winnerId ? (f.p1?.id === f.winnerId ? f.p1 : f.p2) : null;
      const p1 = match?.p1 ?? fromFeed(feedA);
      const p2 = match?.p2 ?? fromFeed(feedB);
      slots.push({
        round: r.id, pos, match, p1, p2,
        p1Label: feedA ? `Sieger ${prevShort} #${feedA.pos}` : "offen",
        p2Label: feedB ? `Sieger ${prevShort} #${feedB.pos}` : "offen",
        winnerId: winnerOf(match),
      });
    }
    result[r.id] = slots;
    prev = slots;
    prevShort = r.short;
  }
  return result;
}

/** Aktuelle Runde = erste Runde mit einem nicht beendeten Spiel */
export function currentRound(bracket: Record<RoundId, Slot[]>): RoundId {
  for (const r of BRACKET_ROUNDS) {
    if (bracket[r.id].some((s) => !s.winnerId)) return r.id;
  }
  return "f";
}

/** Sektion 1–8 (je 8 Spiele in Runde 1) – hilft beim Orientieren in der langen Liste */
export function sectionOf(round: RoundId, pos: number): number {
  const idx = BRACKET_ROUNDS.findIndex((r) => r.id === round);
  const perSection = 8 / 2 ** idx; // R1: 8, R2: 4, R3: 2, AF: 1
  return perSection >= 1 ? Math.ceil(pos / perSection) : 0;
}
