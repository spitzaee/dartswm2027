"use client";
import type { MatchStatus, Player, Round } from "@/lib/types";
import type { AdminMatch } from "./AdminPanel";
import { PlayerAvatar } from "./Avatar";
import { formatTime, useNow } from "./useNow";

type Update = { status: MatchStatus; score1: number | null; score2: number | null; scheduled_at: string | null };

const viennaDay = (t: number) => new Date(t).toLocaleDateString("de-DE", { timeZone: "Europe/Vienna" });

/** Schnell-Eingabe: Spiele von heute (+ überfällige/laufende), Ergebnis mit einem Tipp. */
export function QuickResults({ matches, rounds, byId, pending, onSave }: {
  matches: AdminMatch[]; rounds: Round[]; byId: Map<number, Player>; pending: boolean;
  onSave: (id: number, u: Update) => void;
}) {
  const now = useNow();
  if (now === null) return <div className="h-40 animate-pulse rounded-2xl bg-card" />;

  const today = viennaDay(now);
  const relevant = matches
    .filter((m) => m.status !== "cancelled")
    .filter((m) => {
      if (m.status === "live") return true;
      if (!m.scheduled_at) return false;
      const t = new Date(m.scheduled_at).getTime();
      if (viennaDay(t) === today) return true;
      return m.status === "scheduled" && t < now; // überfällig, noch kein Ergebnis
    })
    .sort((a, b) => (a.scheduled_at ?? "").localeCompare(b.scheduled_at ?? ""));

  const open = relevant.filter((m) => m.status !== "finished");
  const done = relevant.filter((m) => m.status === "finished");

  if (!relevant.length) {
    return <div className="card text-center text-sm text-muted">Heute keine Spiele angesetzt. 🎯</div>;
  }

  const card = (m: AdminMatch) => {
    const round = rounds.find((r) => r.id === m.round_id);
    const w = round?.sets_to_win ?? 3;
    const p1 = byId.get(m.player1_id ?? 0) ?? null;
    const p2 = byId.get(m.player2_id ?? 0) ?? null;
    const opts: [number, number][] = [];
    for (let l = 0; l < w; l++) opts.push([w, l]);
    for (let l = w - 1; l >= 0; l--) opts.push([l, w]);
    const isSel = (a: number, b: number) => m.status === "finished" && m.score1 === a && m.score2 === b;
    const overdue = m.status === "scheduled" && m.scheduled_at && new Date(m.scheduled_at).getTime() < now;

    return (
      <div key={m.id} className={`card mb-3 ${m.status === "finished" ? "opacity-80" : ""}`}>
        <div className="mb-2.5 flex items-center justify-between text-xs text-muted">
          <span>{round?.name} · {m.scheduled_at ? `${formatTime(m.scheduled_at)} Uhr` : "ohne Zeit"}</span>
          {m.status === "finished" ? <span className="pill ok">✓ {m.score1}:{m.score2}</span>
            : m.status === "live" ? <span className="pill live dot">LIVE</span>
            : overdue ? <span className="pill lock">Ergebnis fehlt</span>
            : <span className="pill">angesetzt</span>}
        </div>

        <div className="mb-3 grid grid-cols-[1fr_auto_1fr] items-center gap-2 text-center text-sm">
          <div className="flex flex-col items-center gap-1"><PlayerAvatar player={p1} size={40} /><b className="leading-tight">{p1?.name ?? "offen"}</b></div>
          <span className="text-muted">vs</span>
          <div className="flex flex-col items-center gap-1"><PlayerAvatar player={p2} size={40} /><b className="leading-tight">{p2?.name ?? "offen"}</b></div>
        </div>

        <div className="grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(opts.length, 8)}, 1fr)` }}>
          {opts.map(([a, b]) => (
            <button key={`${a}-${b}`} disabled={pending || !p1 || !p2}
              className={`chip !py-3 text-base ${isSel(a, b) ? "sel" : ""}`}
              onClick={() => onSave(m.id, { status: "finished", score1: a, score2: b, scheduled_at: m.scheduled_at })}>
              {a}:{b}
            </button>
          ))}
        </div>

        <div className="mt-2.5 flex justify-between text-xs">
          {m.status === "scheduled" ? (
            <button className="font-bold text-red" disabled={pending}
              onClick={() => onSave(m.id, { status: "live", score1: 0, score2: 0, scheduled_at: m.scheduled_at })}>● Als LIVE markieren</button>
          ) : <span />}
          {m.status !== "scheduled" && (
            <button className="text-muted underline" disabled={pending}
              onClick={() => confirm("Ergebnis zurücksetzen? Punkte werden wieder entfernt.") &&
                onSave(m.id, { status: "scheduled", score1: null, score2: null, scheduled_at: m.scheduled_at })}>↺ Zurücksetzen</button>
          )}
        </div>
      </div>
    );
  };

  return (
    <div>
      <p className="mb-3 text-xs text-muted">Tippe auf das Endergebnis – fertig. Punkte und Tabelle aktualisieren sich sofort.</p>
      {open.map(card)}
      {done.length > 0 && <div className="section-title">Heute erledigt ({done.length})</div>}
      {done.map(card)}
    </div>
  );
}
