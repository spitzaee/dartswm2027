import Link from "next/link";
import { Check } from "lucide-react";
import type { UserTip } from "@/lib/data";
import { lastName } from "@/lib/names";
import type { Session } from "@/lib/sessions";
import { isOpen, type LeaderRow, type MatchView } from "@/lib/types";
import { UserAvatar } from "./Avatar";

const short = (m: MatchView, i: 1 | 2) => {
  const p = i === 1 ? m.p1 : m.p2;
  return p ? lastName(p.name) : "offen";
};

function points(m: MatchView, t: UserTip | undefined): number | null {
  if (!t || m.status !== "finished" || m.score1 === null || m.score2 === null) return null;
  if (t.score1 === m.score1 && t.score2 === m.score2) return 4;
  return t.score1 > t.score2 === m.score1 > m.score2 ? 2 : 0;
}

/** Alle Tipper (in Tabellenreihenfolge) mit ihren Tipps für die Spiele der aktiven Session */
export function SessionTips({ session, rows, tips, tipped, meId }: {
  session: Session; rows: LeaderRow[]; tips: UserTip[]; tipped: Set<string>; meId?: string;
}) {
  const ms = session.matches;
  const tipOf = new Map(tips.map((t) => [`${t.user_id}:${t.match_id}`, t]));
  const cols = `16px minmax(64px,1fr) repeat(${ms.length}, 40px) 32px`;

  return (
    <div className="card overflow-x-auto !p-2">
      <div className="min-w-fit">
        {/* Kopf: Spiele der Session mit Ergebnis */}
        <div className="grid items-end gap-x-1 px-1 pb-2" style={{ gridTemplateColumns: cols }}>
          <span />
          <span className="meta">{sessionLabel(session)}</span>
          {ms.map((m) => (
            <div key={m.id} className="flex flex-col items-center text-center leading-tight" title={`${m.p1?.name ?? "offen"} – ${m.p2?.name ?? "offen"}`}>
              <span className="w-full truncate text-[10px] text-text-2">{short(m, 1)}</span>
              <span className="w-full truncate text-[10px] text-text-2">{short(m, 2)}</span>
              <span className={`num mt-0.5 text-xs ${m.status === "live" ? "text-neg" : m.status === "finished" ? "font-medium" : "text-muted"}`}>
                {m.status === "scheduled" ? "–" : `${m.score1 ?? 0}:${m.score2 ?? 0}`}
              </span>
            </div>
          ))}
          <span className="meta text-right">Pkt</span>
        </div>

        {rows.map((r, i) => {
          const sessionPts = ms.reduce((s, m) => s + (points(m, tipOf.get(`${r.user_id}:${m.id}`)) ?? 0), 0);
          const anyDone = ms.some((m) => m.status === "finished");
          return (
            <div key={r.user_id}
              className={`grid items-center gap-x-1 rounded-[10px] border px-1 py-1.5 ${r.user_id === meId ? "border-[var(--me-border)]" : "border-transparent"}`}
              style={{ gridTemplateColumns: cols }}>
              <span className="num text-center text-xs text-muted">{i + 1}</span>
              <Link href={`/tipper/${r.user_id}`} className="flex min-w-0 items-center gap-2">
                <span className="hidden min-[420px]:block"><UserAvatar name={r.display_name} url={r.avatar_url} size={28} /></span>
                <span className="truncate text-sm font-medium">{r.display_name}</span>
              </Link>
              {ms.map((m) => <TipCell key={m.id} m={m} tip={tipOf.get(`${r.user_id}:${m.id}`)} done={tipped.has(`${r.user_id}:${m.id}`)} />)}
              <span className="num text-right text-sm font-medium" title={anyDone ? `${sessionPts} Punkte in dieser Session` : "Gesamtpunkte"}>
                {anyDone ? `+${sessionPts}` : r.points}
              </span>
            </div>
          );
        })}
      </div>
    </div>
  );
}

function TipCell({ m, tip, done }: { m: MatchView; tip: UserTip | undefined; done: boolean }) {
  const base = "num flex h-7 items-center justify-center rounded-md text-[13px]";
  if (!tip) {
    // Fremder Tipp bei offenem Spiel: geheim – nur zeigen, ob schon getippt wurde
    if (isOpen(m) && done) return <span className={`${base} text-pos`} title="Getippt – Tipp ist bis zum Tippschluss geheim"><Check size={14} /></span>;
    return <span className={`${base} text-muted`} title="Kein Tipp">–</span>;
  }
  const p = points(m, tip);
  const tone = p === 4 ? "bg-pos/15 text-pos font-medium" : p === 2 ? "bg-raised" : p === 0 ? "text-muted line-through" : "";
  return <span className={`${base} ${tone}`} title={p === null ? undefined : `${p} Punkte`}>{tip.score1}:{tip.score2}</span>;
}

function sessionLabel(s: Session) {
  const d = new Date(s.start);
  const day = d.toLocaleDateString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", timeZone: "Europe/Vienna" });
  const time = d.toLocaleTimeString("de-DE", { hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" });
  return `${day} · ${time}`;
}
