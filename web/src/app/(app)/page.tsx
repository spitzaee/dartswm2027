import Link from "next/link";
import { LeaderRows } from "@/components/LeaderRows";
import { SessionTips } from "@/components/SessionTips";
import { MatchCard } from "@/components/MatchCard";
import { NextLock } from "@/components/NextLock";
import { getCurrentUser, getLeaderboard, getMatches, getTipsFor } from "@/lib/data";
import { activeSession } from "@/lib/sessions";

export default async function Home() {
  const [user, matches, board] = await Promise.all([getCurrentUser(), getMatches(), getLeaderboard()]);
  const myIdx = board.findIndex((r) => r.user_id === user?.id);
  const me = board[myIdx];
  const live = matches.filter((m) => m.status === "live");
  const session = activeSession(matches);
  const { tips, tipped } = await getTipsFor(session?.matches ?? [], board.map((r) => r.user_id), user?.id);

  return (
    <div className="min-[900px]:grid min-[900px]:grid-cols-[1fr_380px] min-[900px]:gap-8">
      <div>
        <h1 className="page-title">Servus{user ? `, ${user.name}` : ""}!</h1>

        <div className="mb-3 grid grid-cols-2 gap-3">
          <Stat label="Dein Platz" value={me ? `${myIdx + 1}.` : "–"} sub={board.length ? `von ${board.length}` : undefined} />
          <Stat label="Punkte" value={me ? String(me.points) : "0"} sub={me?.bonus_points ? `davon ${me.bonus_points} Bonus` : undefined} />
        </div>

        <NextLock matches={matches} />

        {live.length > 0 && (
          <>
            <div className="section-title">Live <Link href="/tippen">Alle Spiele</Link></div>
            {live.map((m) => <MatchCard key={m.id} match={m} />)}
          </>
        )}
      </div>

      <div>
        {session ? (
          <>
            <div className="section-title min-[900px]:!mt-2">Tipps der Session <Link href="/tabelle">Tabelle</Link></div>
            <SessionTips session={session} rows={board} tips={tips} tipped={tipped} meId={user?.id} />
          </>
        ) : (
          <>
            <div className="section-title min-[900px]:!mt-2">Tabelle <Link href="/tabelle">Komplett</Link></div>
            <LeaderRows rows={board.slice(0, 5)} meId={user?.id} />
          </>
        )}
      </div>
    </div>
  );
}

function Stat({ label, value, sub }: { label: string; value: string; sub?: string }) {
  return (
    <div className="card !p-4">
      <div className="text-[13px] text-text-2">{label}</div>
      <div className="num mt-1 text-[28px] leading-none font-medium">{value}</div>
      {sub && <div className="meta mt-2">{sub}</div>}
    </div>
  );
}
