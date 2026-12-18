"use client";
import { useState, useTransition } from "react";
import { saveTip } from "@/app/actions";
import { lastName } from "@/lib/names";
import { isOpen, lockTime, tipPoints, type MatchView, type Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { formatCountdown, formatTime, useNow } from "./useNow";

function Side({ p, won, lost }: { p: Player | null; won: boolean; lost: boolean }) {
  return (
    <div className={`flex flex-col items-center gap-2 text-center ${lost ? "opacity-50" : ""}`}>
      <PlayerAvatar player={p} />
      <div className={`text-sm leading-tight ${won ? "font-semibold text-text" : "font-medium"}`}>{p?.name ?? "offen"}</div>
      {p && (
        <div className="meta leading-tight">
          {p.world_rank ? `Nr. ${p.world_rank}` : "ohne Rang"}{p.nickname ? ` · ${p.nickname}` : ""}
        </div>
      )}
    </div>
  );
}

export function MatchCard({ match }: { match: MatchView }) {
  const now = useNow();
  const [tip, setTip] = useState(match.myTip ? [match.myTip.score1, match.myTip.score2] : null);
  const [msg, setMsg] = useState<{ ok: boolean; text: string } | null>(null);
  const [pending, start] = useTransition();

  const w = match.round.sets_to_win;
  const bestOf = 2 * w - 1;
  const lock = lockTime(match);
  const open = now !== null && isOpen(match, now);
  const done = match.status === "finished";
  const p1won = done && (match.score1 ?? 0) > (match.score2 ?? 0);
  const p2won = done && (match.score2 ?? 0) > (match.score1 ?? 0);

  const options: [number, number][] = [];
  for (let l = 0; l < w; l++) options.push([w, l]);
  for (let l = w - 1; l >= 0; l--) options.push([l, w]);

  function choose(a: number, b: number) {
    const prev = tip;
    setTip([a, b]);
    start(async () => {
      const res = await saveTip(match.id, a, b);
      if (res.ok) setMsg({ ok: true, text: `Tipp ${a}:${b} gespeichert` });
      else { setTip(prev); setMsg({ ok: false, text: res.error }); }
    });
  }

  let status: React.ReactNode;
  if (done) status = <span className="status">Beendet</span>;
  else if (match.status === "live") status = <span className="status live">Live</span>;
  else if (now === null) status = <span className="status">&nbsp;</span>;
  else if (lock === null) status = <span className="status">Termin offen</span>;
  else if (!open) status = <span className="status">Tipps gesperrt</span>;
  else {
    const left = (lock ?? 0) - now;
    status = <span className={`status ${left < 3_600_000 ? "warn" : ""}`}>Tippschluss in <span className="num">{formatCountdown(left)}</span></span>;
  }

  const pts = tipPoints({ ...match, myTip: tip ? { match_id: match.id, score1: tip[0], score2: tip[1] } : null });
  const tippedP1 = tip ? tip[0] > tip[1] : null;

  return (
    <div className="card mb-3">
      <div className="mb-4 flex items-center justify-between">
        <span className="meta">{match.round.name}{match.scheduled_at ? ` · ${formatTime(match.scheduled_at)}` : ""}</span>
        {status}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-start gap-2">
        <Side p={match.p1} won={p1won} lost={p2won} />
        <div className="min-w-[88px] pt-3 text-center">
          <div className="num text-[28px] leading-none font-medium">
            {match.status === "scheduled"
              ? match.scheduled_at ? formatTime(match.scheduled_at) : "–"
              : `${match.score1 ?? 0}:${match.score2 ?? 0}`}
          </div>
          <div className="meta mt-2">{match.status === "live" ? "Sets" : `Best of ${bestOf}`}</div>
        </div>
        <Side p={match.p2} won={p2won} lost={p1won} />
      </div>

      {open ? (
        <>
          <div className="mt-4 grid gap-2" style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 8)}, 1fr)` }}>
            {options.map(([a, b]) => (
              <button key={`${a}-${b}`} disabled={pending} onClick={() => choose(a, b)}
                className={`chip num text-sm ${tip?.[0] === a && tip?.[1] === b ? "sel" : ""}`}>
                {a}:{b}
              </button>
            ))}
          </div>
          <div className="mt-4 flex items-center justify-between gap-3 border-t border-line pt-3 text-[13px]">
            <span className="text-text-2">
              {msg ? <span className={msg.ok ? "text-pos" : "text-neg"}>{msg.text}</span>
                : tip ? <>Dein Tipp <span className="num text-text">{tip[0]}:{tip[1]}</span> · änderbar bis {lock && formatTime(new Date(lock).toISOString())}</>
                : <span className="text-accent-text">Noch kein Tipp abgegeben</span>}
            </span>
            <span className="meta shrink-0">{match.tipCount} getippt</span>
          </div>
        </>
      ) : now !== null && (
        <>
          <div className="mt-4 flex items-center justify-between border-t border-line pt-3 text-[13px]">
            <span className="text-text-2">
              {tip ? <>Dein Tipp <span className="num text-text">{tip[0]}:{tip[1]}</span></> : lock === null ? "Tippen geht, sobald der Termin feststeht" : "Kein Tipp abgegeben"}
            </span>
            {pts !== null ? <span className={`pts ${pts > 0 ? "hit" : ""}`}>+{pts} Pkt</span>
              : match.status === "live" ? <span className="meta">läuft</span> : null}
          </div>
          {match.dist && match.p1 && match.p2 && (
            <div className="mt-3">
              <div className="flex h-1.5 overflow-hidden rounded-full bg-raised">
                <i style={{ width: `${match.dist[0]}%` }} className={tippedP1 === true ? "bg-accent" : "bg-muted"} />
                <i style={{ width: `${match.dist[1]}%` }} className={tippedP1 === false ? "bg-accent" : "bg-raised"} />
              </div>
              <div className="meta mt-2 flex justify-between">
                <span><span className="num">{match.dist[0]}%</span> {lastName(match.p1.name)}</span>
                <span><span className="num">{match.dist[1]}%</span> {lastName(match.p2.name)}</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
