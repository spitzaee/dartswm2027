import type { MatchView, Player } from "./types";

/* =====================================================================
   Bonustipps: Kategorien, Auswahlregeln und Punkteberechnung.
   Reine Funktionen – laufen auf dem Server und im Browser.
   ===================================================================== */

export type BonusFilter = "all" | "german" | "outsider" | "world" | "debut" | "women";
export type BonusKind = "champion" | "semis" | "furthest" | "estimate" | "adminpick";
export type StatKey = "total_180s" | "total_9darters" | "worst_avg_r1" | "worst_avg_r1_lead";

export type BonusCategory = {
  id: string;
  label: string;
  hint: string;
  kind: BonusKind;
  picks: number;          // Anzahl auswählbarer Spieler (0 bei Schätzungen)
  points: number;         // je Treffer bzw. für den nächsten Schätzwert
  exactPoints?: number;   // Schätzungen: exakt getroffen
  filter: BonusFilter;
  stat?: StatKey;
};

export const BONUS_CATEGORIES: BonusCategory[] = [
  { id: "champion", label: "Weltmeister", kind: "champion", picks: 1, points: 10, filter: "all",
    hint: "10 Punkte, wenn dein Spieler Weltmeister wird." },
  { id: "semis", label: "Halbfinalisten", kind: "semis", picks: 4, points: 6, filter: "all",
    hint: "6 Punkte für jeden Spieler, der ins Halbfinale kommt (max. 24)." },
  { id: "german", label: "Bester Deutschsprachiger", kind: "furthest", picks: 1, points: 6, filter: "german",
    hint: "Österreich, Deutschland, Schweiz: Wer kommt am weitesten? Bei Gleichstand zählen alle. 6 Punkte." },
  { id: "outsider", label: "Bester außerhalb der Top 32", kind: "furthest", picks: 1, points: 6, filter: "outsider",
    hint: "Wer außerhalb der Top 32 der PDC-Weltrangliste kommt am weitesten? Bei Gleichstand zählen alle. 6 Punkte." },
  { id: "world", label: "Bester außerhalb Europas", kind: "furthest", picks: 1, points: 6, filter: "world",
    hint: "Wer von außerhalb Europas kommt am weitesten? Bei Gleichstand zählen alle. 6 Punkte." },
  { id: "debut", label: "Bester WM-Debütant", kind: "furthest", picks: 1, points: 6, filter: "debut",
    hint: "Wer von den WM-Neulingen kommt am weitesten? Bei Gleichstand zählen alle. 6 Punkte." },
  { id: "women", label: "Beste Frau", kind: "furthest", picks: 1, points: 6, filter: "women",
    hint: "Welche Spielerin kommt am weitesten? Bei Gleichstand zählen alle. 6 Punkte." },
  { id: "worstr1", label: "Schlechtester Average in Runde 1", kind: "adminpick", picks: 1, points: 6, filter: "all",
    stat: "worst_avg_r1", hint: "Wer spielt in der 1. Runde den schlechtesten 3-Dart-Average? 6 Punkte." },
  { id: "s180", label: "Anzahl 180er", kind: "estimate", picks: 0, points: 6, exactPoints: 12, filter: "all",
    stat: "total_180s", hint: "Wie viele 180er fallen im ganzen Turnier? Exakt: 12 Punkte, sonst der Nächste: 6 Punkte." },
  { id: "nine", label: "Anzahl 9-Darter", kind: "estimate", picks: 0, points: 2, exactPoints: 2, filter: "all",
    stat: "total_9darters", hint: "Wie viele 9-Darter gibt es im Turnier? Wer am nächsten dran ist: 2 Punkte." },
];

const GERMAN_SPEAKING = new Set(["AUT", "GER", "SUI", "LIE"]);
const EUROPE = new Set([
  "ENG", "SCO", "WAL", "NIR", "IRL", "GBR", "NED", "BEL", "LUX", "GER", "AUT", "SUI", "LIE", "POL", "CZE", "SVK",
  "HUN", "SLO", "CRO", "SRB", "BIH", "MNE", "MKD", "ALB", "GRE", "BUL", "ROU", "MDA", "UKR", "BLR", "RUS", "LAT",
  "LTU", "EST", "FIN", "SWE", "NOR", "DEN", "ISL", "FRA", "ESP", "POR", "AND", "ITA", "SMR", "MLT", "GIB", "CYP",
  "TUR", "MON", "FRO", "KOS", "GEO", "ARM",
]);

export function isEligible(p: Player, filter: BonusFilter): boolean {
  const cc = (p.country_code ?? "").toUpperCase();
  switch (filter) {
    case "german": return GERMAN_SPEAKING.has(cc);
    case "outsider": return p.world_rank === null || p.world_rank > 32;
    case "world": return cc !== "" && !EUROPE.has(cc);
    case "debut": return Boolean(p.is_debutant);
    case "women": return Boolean(p.is_female);
    default: return true;
  }
}

export function eligiblePlayers(players: Player[], filter: BonusFilter) {
  return players
    .filter((p) => isEligible(p, filter))
    .sort((a, b) => (a.world_rank ?? 9999) - (b.world_rank ?? 9999) || a.name.localeCompare(b.name));
}

/** Tippschluss für Bonustipps: Beginn des ersten Spiels (null = noch keine Spiele angesetzt) */
export function bonusLockTime(matches: Pick<MatchView, "scheduled_at">[]): number | null {
  const times = matches.map((m) => m.scheduled_at).filter(Boolean).map((t) => new Date(t!).getTime());
  return times.length ? Math.min(...times) : null;
}

/* ---------- Turnierstand ---------- */
const ROUND_ORDER: Record<string, number> = { r1: 1, r2: 2, r3: 3, r4: 4, qf: 5, sf: 6, f: 7 };
const CHAMPION_LEVEL = 8;

type TournamentState = {
  reached: Map<number, number>; // höchste erreichte Runde je Spieler
  eliminated: Set<number>;
  champion: number | null;
  qfWinners: number[] | null;   // nur wenn alle 4 Viertelfinals beendet
  r1Done: Set<number>;          // Spieler, deren Erstrundenspiel beendet ist
};

function winnerOf(m: MatchView): { w: number; l: number } | null {
  if (m.status !== "finished" || !m.p1 || !m.p2 || m.score1 === null || m.score2 === null) return null;
  return m.score1 > m.score2 ? { w: m.p1.id, l: m.p2.id } : { w: m.p2.id, l: m.p1.id };
}

export function tournamentState(matches: MatchView[]): TournamentState {
  const reached = new Map<number, number>();
  const eliminated = new Set<number>();
  const r1Done = new Set<number>();
  let champion: number | null = null;
  const qf = matches.filter((m) => m.round.id === "qf");
  for (const m of matches) {
    const lvl = ROUND_ORDER[m.round.id] ?? 0;
    for (const p of [m.p1, m.p2]) if (p) reached.set(p.id, Math.max(reached.get(p.id) ?? 0, lvl));
    const r = winnerOf(m);
    if (r) {
      eliminated.add(r.l);
      if (m.round.id === "r1") { r1Done.add(r.w); r1Done.add(r.l); }
      // Sieger hat die nächste Runde erreicht – auch wenn das Spiel dort noch nicht angelegt ist
      reached.set(r.w, Math.max(reached.get(r.w) ?? 0, lvl + 1));
      if (m.round.id === "f") { champion = r.w; reached.set(r.w, CHAMPION_LEVEL); }
    }
  }
  const qfResults = qf.map(winnerOf);
  const qfWinners = qf.length === 4 && qfResults.every(Boolean) ? qfResults.map((r) => r!.w) : null;
  return { reached, eliminated, champion, qfWinners, r1Done };
}

export type CategoryStatus = {
  decided: boolean;
  correct: number[];      // richtige Spieler (bei Schätzungen leer)
  actual: number | null;  // Schätzungen: tatsächlicher Wert
  lead?: number | null;   // adminpick: vorläufig führender Spieler
};

export function categoryStatus(
  cat: BonusCategory, state: TournamentState, players: Player[], stats: Partial<Record<StatKey, number | null>>,
): CategoryStatus {
  const none: CategoryStatus = { decided: false, correct: [], actual: null };
  switch (cat.kind) {
    case "champion":
      return state.champion ? { decided: true, correct: [state.champion], actual: null } : none;
    case "semis":
      return state.qfWinners ? { decided: true, correct: state.qfWinners, actual: null } : none;
    case "adminpick": {
      const id = cat.stat ? stats[cat.stat] ?? null : null;
      if (id !== null) return { decided: true, correct: [id], actual: null };
      return { ...none, lead: stats.worst_avg_r1_lead ?? null };
    }
    case "estimate": {
      const actual = cat.stat ? stats[cat.stat] ?? null : null;
      return { decided: state.champion !== null && actual !== null, correct: [], actual };
    }
    case "furthest": {
      // nur Spieler, die im Turnier stehen
      const pool = players.filter((p) => isEligible(p, cat.filter) && state.reached.has(p.id));
      if (!pool.length) return none;
      const alive = pool.filter((p) => !state.eliminated.has(p.id) && p.id !== state.champion);
      const done = pool.filter((p) => !alive.includes(p));
      const maxDone = Math.max(0, ...done.map((p) => state.reached.get(p.id) ?? 0));
      if (alive.length === 0) {
        return { decided: true, correct: done.filter((p) => state.reached.get(p.id) === maxDone).map((p) => p.id), actual: null };
      }
      if (alive.length === 1 && (state.reached.get(alive[0].id) ?? 0) > maxDone) {
        return { decided: true, correct: [alive[0].id], actual: null };
      }
      return none;
    }
  }
}

export type BonusTip = { user_id: string; category: string; player_ids: number[]; number_value: number | null };

/** Bonuspunkte je Mitspieler und Kategorie (nur entschiedene Kategorien zählen) */
export function bonusPoints(
  tips: BonusTip[], statuses: Record<string, CategoryStatus>,
): Map<string, Record<string, number>> {
  const result = new Map<string, Record<string, number>>();
  const add = (u: string, c: string, pts: number) => {
    const r = result.get(u) ?? {};
    r[c] = pts;
    result.set(u, r);
  };
  for (const cat of BONUS_CATEGORIES) {
    const st = statuses[cat.id];
    if (!st?.decided) continue;
    const catTips = tips.filter((t) => t.category === cat.id);
    if (cat.kind === "estimate") {
      const valid = catTips.filter((t) => t.number_value !== null);
      if (!valid.length || st.actual === null) continue;
      const minDiff = Math.min(...valid.map((t) => Math.abs(t.number_value! - st.actual!)));
      for (const t of valid) {
        const diff = Math.abs(t.number_value! - st.actual);
        add(t.user_id, cat.id, diff === 0 ? cat.exactPoints ?? cat.points : diff === minDiff ? cat.points : 0);
      }
    } else {
      for (const t of catTips) {
        const hits = t.player_ids.filter((id) => st.correct.includes(id)).length;
        add(t.user_id, cat.id, hits * cat.points);
      }
    }
  }
  return result;
}

/* ---------- Übersicht: Kann ein Tipp noch gewinnen? ---------- */
export type PickState = "correct" | "dead" | "open";

const SEMI_LEVEL = ROUND_ORDER.sf;

/** Spieler-Tipp in einer Kategorie: schon richtig, ausgeschieden (kann nicht mehr gewinnen) oder noch offen */
export function pickState(
  cat: BonusCategory, playerId: number, state: TournamentState, status: CategoryStatus, players: Player[],
): PickState {
  if (status.decided) return status.correct.includes(playerId) ? "correct" : "dead";
  const reached = state.reached.get(playerId) ?? 0;
  const out = state.eliminated.has(playerId);
  switch (cat.kind) {
    case "champion":
      return out ? "dead" : "open";
    case "semis":
      return reached >= SEMI_LEVEL ? "correct" : out ? "dead" : "open";
    case "furthest": {
      if (!out) return "open";
      // ausgeschieden und ein anderer Spieler der Kategorie ist schon weiter gekommen
      const best = Math.max(0, ...players
        .filter((p) => p.id !== playerId && isEligible(p, cat.filter))
        .map((p) => state.reached.get(p.id) ?? 0));
      return best > reached ? "dead" : "open";
    }
    case "adminpick":
      // Erstrundenspiel beendet und schlechter war bisher jemand anderes
      return status.lead != null && status.lead !== playerId && state.r1Done.has(playerId) ? "dead" : "open";
    default:
      return "open";
  }
}

/** Schätzung kann nicht mehr die nächste sein: Der Endwert ist mindestens `current`,
 *  und ein höherer Tipp liegt dann in jedem Fall näher dran. */
export function estimateDead(value: number, all: number[], current: number | null): boolean {
  if (current === null || value >= current) return false;
  return all.some((y) => y > value && value + y < 2 * current);
}
