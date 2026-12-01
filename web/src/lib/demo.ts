import type { LeaderRow, MatchView, Player, Round } from "./types";

/** Beispieldaten für den Demo-Modus (ohne Supabase-Zugangsdaten). */
const pl = (id: number, name: string, nickname: string, country_code: string, world_rank: number): Player => ({
  id, name, nickname, country_code, world_rank, photo_url: null,
});

const P = {
  littler: pl(1, "Luke Littler", "The Nuke", "ENG", 1),
  humphries: pl(2, "Luke Humphries", "Cool Hand Luke", "ENG", 2),
  vanveen: pl(3, "Gian van Veen", "The Giant", "NED", 5),
  price: pl(4, "Gerwyn Price", "The Iceman", "WAL", 6),
  mvg: pl(5, "Michael van Gerwen", "Mighty Mike", "NED", 7),
  rock: pl(6, "Josh Rock", "Rocky", "NIR", 12),
  schindler: pl(7, "Martin Schindler", "The Wall", "GER", 16),
  aspinall: pl(8, "Nathan Aspinall", "The Asp", "ENG", 9),
  clemens: pl(9, "Gabriel Clemens", "German Giant", "GER", 30),
  cross: pl(10, "Rob Cross", "Voltage", "ENG", 10),
  pietreczko: pl(11, "Ricardo Pietreczko", "Pikachu", "GER", 28),
  dobey: pl(12, "Chris Dobey", "Hollywood", "ENG", 11),
  wright: pl(13, "Peter Wright", "Snakebite", "SCO", 20),
  heta: pl(14, "Damon Heta", "The Heat", "AUS", 14),
};

const EXTRA: Player[] = [
  pl(15, "Mensur Suljović", "The Gentle", "AUT", 41),
  pl(16, "Rusty-Jake Rodriguez", "Rusty", "AUT", 58),
  pl(17, "Florian Hempel", "Hempi", "GER", 52),
  { ...pl(18, "Stefan Bellmont", "The Swiss", "SUI", 96), is_debutant: true },
  { ...pl(19, "Ryusei Azemoto", "Ryu", "JPN", 88), is_debutant: true },
  pl(20, "Paolo Nebrida", "The Filipino", "PHI", 77),
  { ...pl(21, "Danny Lauby", "Lauby", "USA", 70), is_debutant: true },
  { ...pl(22, "Beau Greaves", "Queen of the Palace", "ENG", 64), is_female: true },
  { ...pl(23, "Fallon Sherrock", "Queen of the Palace", "ENG", 110), is_female: true },
  { ...pl(24, "Noa-Lynn van Leuven", "The Duchess", "NED", 99), is_female: true },
];

export function demoPlayers(): Player[] {
  return [...Object.values(P), ...EXTRA];
}

const R2: Round = { id: "r1", name: "1. Runde", sets_to_win: 3 };

export function demoMatches(): MatchView[] {
  const now = Date.now();
  const at = (min: number) => new Date(now + min * 60_000).toISOString();
  const base = { round: R2, tipCount: 9 };
  return [
    { ...base, id: 1, bracket_pos: 1, p1: P.littler, p2: P.wright, scheduled_at: at(-26 * 60), status: "finished", score1: 3, score2: 0, myTip: { match_id: 1, score1: 3, score2: 0 }, dist: [89, 11] },
    { ...base, id: 2, bracket_pos: 2, p1: P.clemens, p2: P.cross, scheduled_at: at(-24 * 60), status: "finished", score1: 3, score2: 2, myTip: { match_id: 2, score1: 2, score2: 3 }, dist: [33, 67] },
    { ...base, id: 3, bracket_pos: 3, p1: P.vanveen, p2: P.heta, scheduled_at: at(-23 * 60), status: "finished", score1: 3, score2: 1, myTip: { match_id: 3, score1: 3, score2: 2 }, dist: [78, 22] },
    { ...base, id: 4, bracket_pos: 4, p1: P.schindler, p2: P.aspinall, scheduled_at: at(-35), status: "live", score1: 2, score2: 1, myTip: { match_id: 4, score1: 3, score2: 2 }, dist: [44, 56] },
    { ...base, id: 5, bracket_pos: 5, p1: P.humphries, p2: P.rock, scheduled_at: at(48), status: "scheduled", score1: null, score2: null, myTip: null, dist: null, tipCount: 6 },
    { ...base, id: 6, bracket_pos: 6, p1: P.pietreczko, p2: P.mvg, scheduled_at: at(108), status: "scheduled", score1: null, score2: null, myTip: { match_id: 6, score1: 1, score2: 3 }, dist: null, tipCount: 5 },
    { ...base, id: 7, bracket_pos: 7, p1: P.price, p2: P.dobey, scheduled_at: at(168), status: "scheduled", score1: null, score2: null, myTip: null, dist: null, tipCount: 4 },
  ];
}

export function demoLeaderboard(): LeaderRow[] {
  const rows: [string, number, number][] = [
    ["Sandra", 52, 9], ["Michi", 49, 8], ["Du", 46, 7], ["Jonas", 44, 6], ["Lena", 41, 6],
    ["Tobi", 38, 5], ["Kathi", 35, 4], ["Stefan", 31, 3], ["Alex", 24, 2],
  ];
  return rows.map(([display_name, points, exact_hits], i) => ({
    user_id: i === 2 ? "demo-me" : `demo-${i}`, display_name, avatar_url: null, points, exact_hits, rated_tips: 19,
  }));
}
