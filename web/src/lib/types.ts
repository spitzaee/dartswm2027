export type Player = {
  id: number;
  name: string;
  nickname: string | null;
  country_code: string | null;
  world_rank: number | null;
  photo_url: string | null;
  is_debutant?: boolean;
  is_female?: boolean;
  photo_credit?: string | null;
  photo_source?: string | null;
};

export type Round = { id: string; name: string; sets_to_win: number };

export type MatchStatus = "scheduled" | "live" | "finished" | "cancelled";

export type Tip = { match_id: number; score1: number; score2: number };

export type MatchView = {
  id: number;
  bracket_pos: number;
  match_no?: number | null;   // PDC-Spielnummer (Reihenfolge innerhalb der Session)
  round: Round;
  p1: Player | null;
  p2: Player | null;
  scheduled_at: string | null;
  status: MatchStatus;
  score1: number | null;
  score2: number | null;
  myTip: Tip | null;
  /** Prozent der Tipps auf Spieler 1 / 2 – nur nach Tippschluss bekannt */
  dist: [number, number] | null;
  tipCount: number;
};

export type LeaderRow = {
  user_id: string;
  display_name: string;
  avatar_url: string | null;
  points: number;          // gesamt = Spieltipps + Bonus
  exact_hits: number;
  rated_tips: number;
  bonus_points?: number;
};

/** Tippschluss: genau zur angesetzten Startzeit (= Session-Start), kein Vorlauf */
export const LOCK_MINUTES = 0;

export function lockTime(m: Pick<MatchView, "scheduled_at">): number | null {
  return m.scheduled_at ? new Date(m.scheduled_at).getTime() - LOCK_MINUTES * 60_000 : null;
}

export function isOpen(m: Pick<MatchView, "scheduled_at" | "status">, now = Date.now()): boolean {
  const lock = lockTime(m);
  return m.status === "scheduled" && lock !== null && now < lock;
}

/** 4 Punkte exakt, 2 Punkte richtiger Sieger */
export function tipPoints(m: MatchView): number | null {
  if (!m.myTip || m.status !== "finished" || m.score1 === null || m.score2 === null) return null;
  const { score1: x, score2: y } = m.myTip;
  if (x === m.score1 && y === m.score2) return 4;
  if (x > y === m.score1 > m.score2) return 2;
  return 0;
}
