import Link from "next/link";
import { LeaderRows } from "@/components/LeaderRows";
import { MatchCard } from "@/components/MatchCard";
import { NextLock } from "@/components/NextLock";
import { getCurrentUser, getLeaderboard, getMatches } from "@/lib/data";

export default async function Home() {
  const [user, matches, board] = await Promise.all([getCurrentUser(), getMatches(), getLeaderboard()]);
  const myIdx = board.findIndex((r) => r.user_id === user?.id);
  const me = board[myIdx];
  const live = matches.filter((m) => m.status === "live");

  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3 text-[22px] font-extrabold">Servus{user ? `, ${user.name}` : ""}! 🎯</h2>

      <div className="mb-3 grid grid-cols-3 gap-2.5">
        <Stat label="Dein Platz" value={me ? `${myIdx + 1}.` : "–"} />
        <Stat label="Punkte" value={me ? String(me.points) : "0"} />
        <Stat label="Exakte" value={me ? String(me.exact_hits) : "0"} sub={me ? `von ${me.rated_tips}` : undefined} />
      </div>

      <NextLock matches={matches} />

      {live.length > 0 && (
        <>
          <div className="section-title">Live <Link href="/tippen" className="text-[13px] normal-case tracking-normal text-green">Alle Spiele</Link></div>
          {live.map((m) => <MatchCard key={m.id} match={m} />)}
        </>
      )}

      <div className="section-title">Tabelle <Link href="/tabelle" className="text-[13px] normal-case tracking-normal text-green">Komplett</Link></div>
      <LeaderRows rows={board.slice(0, 4)} meId={user?.id} />
    </>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card !p-3">
      <span className="text-xs text-muted">{label}</span>
      <b className="mt-0.5 block text-2xl font-extrabold">{value}</b>
      {sub && <span className="text-xs text-muted">{sub}</span>}
    </div>
  );
}
