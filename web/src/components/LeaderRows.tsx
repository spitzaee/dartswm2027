import Link from "next/link";
import type { LeaderRow } from "@/lib/types";
import { UserAvatar } from "./Avatar";

/** Tabellenzeilen: Platz, Bild (vergrößerbar), Name – rechts S (Spiele), B (Bonus) und Gesamtpunkte.
 *  Name, S, B und Gesamt führen zur Detailseite des Tippers. */
export function LeaderRows({ rows, meId }: { rows: LeaderRow[]; meId?: string }) {
  return (
    <div>
      {rows.map((r, i) => {
        const bonus = r.bonus_points ?? 0;
        const games = r.points - bonus;
        const href = `/tipper/${r.user_id}`;
        return (
          <div key={r.user_id} className={`row ${r.user_id === meId ? "me" : ""}`}>
            <div className="w-[22px] text-center font-extrabold text-muted">{i + 1}</div>
            <UserAvatar name={r.display_name} url={r.avatar_url} />
            <Link href={href} className="min-w-0 flex-1 font-bold">
              <span className="block truncate">{r.display_name}</span>
              <small className="block text-xs font-medium text-muted">{r.exact_hits} exakte Tipps</small>
            </Link>
            <Link href={`${href}?tab=spiele`} className="flex flex-col items-center rounded-lg px-1.5 py-0.5 hover:bg-card2" title="Punkte aus Spieltipps">
              <span className="text-[10px] font-bold text-muted">S</span>
              <span className="text-sm font-bold tabular-nums">{games}</span>
            </Link>
            <Link href={`${href}?tab=bonus`} className="flex flex-col items-center rounded-lg px-1.5 py-0.5 hover:bg-card2" title="Punkte aus Bonustipps">
              <span className="text-[10px] font-bold text-muted">B</span>
              <span className="text-sm font-bold tabular-nums">{bonus}</span>
            </Link>
            <Link href={href} className="min-w-[38px] text-right text-lg font-extrabold tabular-nums">{r.points}</Link>
          </div>
        );
      })}
    </div>
  );
}
