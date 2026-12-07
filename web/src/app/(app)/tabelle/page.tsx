import Link from "next/link";
import { UserAvatar } from "@/components/Avatar";
import { LeaderRows } from "@/components/LeaderRows";
import { getCurrentUser, getLeaderboard } from "@/lib/data";

export default async function TabellePage() {
  const [user, board] = await Promise.all([getCurrentUser(), getLeaderboard()]);
  const top = board.slice(0, 3);

  return (
    <div className="mx-auto max-w-[720px]">
      <h1 className="page-title">Tabelle</h1>

      {top.length > 0 && (
        <section className="card mb-4 !p-0" aria-label="Die ersten drei">
          {top.map((r, i) => (
            <div key={r.user_id} className={`flex items-center gap-4 px-4 py-3 ${i > 0 ? "border-t border-line" : ""}`}>
              <span className={`num w-5 text-center text-lg ${i === 0 ? "text-accent-text" : "text-muted"}`}>{i + 1}</span>
              <UserAvatar name={r.display_name} url={r.avatar_url} size={i === 0 ? 48 : 40} />
              <Link href={`/tipper/${r.user_id}`} className="min-w-0 flex-1">
                <span className={`block truncate ${i === 0 ? "text-base font-medium" : "text-[15px]"}`}>{r.display_name}</span>
                <span className="meta">
                  <span className="num">{r.points - (r.bonus_points ?? 0)}</span> Spiele · <span className="num">{r.bonus_points ?? 0}</span> Bonus
                </span>
              </Link>
              <span className={`num ${i === 0 ? "text-[32px]" : "text-2xl"} leading-none font-medium`}>{r.points}</span>
            </div>
          ))}
        </section>
      )}

      <LeaderRows rows={board} meId={user?.id} />
    </div>
  );
}
