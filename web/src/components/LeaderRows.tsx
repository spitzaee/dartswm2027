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
            <span className="num w-6 text-center text-sm text-muted">{i + 1}</span>
            <UserAvatar name={r.display_name} url={r.avatar_url} />
            <Link href={href} className="min-w-0 flex-1 truncate text-[15px] font-medium">{r.display_name}</Link>
            <Link href={`${href}?tab=spiele`} className="flex w-9 flex-col items-center rounded-md py-1 transition-colors hover:bg-raised" title="Punkte aus Spieltipps">
              <span className="text-[11px] text-muted">S</span>
              <span className="num text-sm text-text-2">{games}</span>
            </Link>
            <Link href={`${href}?tab=bonus`} className="flex w-9 flex-col items-center rounded-md py-1 transition-colors hover:bg-raised" title="Punkte aus Bonustipps">
              <span className="text-[11px] text-muted">B</span>
              <span className="num text-sm text-text-2">{bonus}</span>
            </Link>
            <Link href={href} className="num min-w-10 text-right text-lg font-medium">{r.points}</Link>
          </div>
        );
      })}
    </div>
  );
}
