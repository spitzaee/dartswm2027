import type { LeaderRow } from "@/lib/types";
import { UserAvatar } from "./Avatar";

export function LeaderRows({ rows, meId }: { rows: LeaderRow[]; meId?: string }) {
  return (
    <div>
      {rows.map((r, i) => (
        <div key={r.user_id} className={`row ${r.user_id === meId ? "me" : ""}`}>
          <div className="w-[22px] text-center font-extrabold text-muted">{i + 1}</div>
          <UserAvatar name={r.display_name} url={r.avatar_url} />
          <div className="flex-1 font-bold">
            {r.display_name}
            <small className="block text-xs font-medium text-muted">
              {r.exact_hits} exakte Tipps{r.bonus_points ? ` · ${r.bonus_points} Bonus` : ""}
            </small>
          </div>
          <div className="text-lg font-extrabold tabular-nums">{r.points}</div>
        </div>
      ))}
    </div>
  );
}
