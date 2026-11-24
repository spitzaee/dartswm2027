import { UserAvatar } from "@/components/Avatar";
import { LeaderRows } from "@/components/LeaderRows";
import { getCurrentUser, getLeaderboard } from "@/lib/data";
import type { LeaderRow } from "@/lib/types";

export default async function TabellePage() {
  const [user, board] = await Promise.all([getCurrentUser(), getLeaderboard()]);
  const [g, s, b] = board;

  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">Tabelle</h2>
      {g && (
        <div className="mt-2 mb-[18px] grid grid-cols-[1fr_1.15fr_1fr] items-end gap-2">
          <Pod row={s} place="2" h={72} />
          <Pod row={g} place="👑" h={96} gold />
          <Pod row={b} place="3" h={56} />
        </div>
      )}
      <LeaderRows rows={board} meId={user?.id} />
    </>
  );
}

function Pod({ row, place, h, gold }: { row?: LeaderRow; place: string; h: number; gold?: boolean }) {
  if (!row) return <div />;
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <UserAvatar name={row.display_name} url={row.avatar_url} size={gold ? 60 : 48} />
      <b className="text-[13px]">{row.display_name}</b>
      <div className={`w-full rounded-t-[14px] rounded-b-md border px-1 py-2.5 font-extrabold ${gold ? "border-gold/50 bg-gradient-to-b from-gold/20 to-card" : "border-line bg-card"}`}
        style={{ height: h }}>
        <span className="block text-xl">{place}</span>{row.points} Pkt
      </div>
    </div>
  );
}
