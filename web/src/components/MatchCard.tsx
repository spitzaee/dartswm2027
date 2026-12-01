"use client";
import { useState, useTransition } from "react";
import { saveTip } from "@/app/actions";
import { lastName } from "@/lib/names";
import { isOpen, lockTime, tipPoints, type MatchView, type Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { formatCountdown, formatTime, useNow } from "./useNow";

function Side({ p, win }: { p: Player | null; win: boolean }) {
  return (
    <div className="flex flex-col items-center gap-1.5 text-center">
      <PlayerAvatar player={p} />
      <div className={`text-sm leading-tight font-bold ${win ? "text-green" : ""}`}>{p?.name ?? "offen"}</div>
      {p && <div className="text-[11.5px] text-muted">#{p.world_rank} · {p.nickname}</div>}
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
  const p1won = match.status === "finished" && (match.score1 ?? 0) > (match.score2 ?? 0);
  const p2won = match.status === "finished" && (match.score2 ?? 0) > (match.score1 ?? 0);

  const options: [number, number][] = [];
  for (let l = 0; l < w; l++) options.push([w, l]);
  for (let l = w - 1; l >= 0; l--) options.push([l, w]);

  function choose(a: number, b: number) {
    const prev = tip;
    setTip([a, b]);
    start(async () => {
      const res = await saveTip(match.id, a, b);
      if (res.ok) setMsg({ ok: true, text: `Tipp ${a}:${b} gespeichert ✓` });
      else { setTip(prev); setMsg({ ok: false, text: res.error }); }
    });
  }

  let head: React.ReactNode;
  if (match.status === "finished") head = <span className="pill">Beendet</span>;
  else if (match.status === "live") head = <span className="pill live dot">LIVE</span>;
  else if (now === null) head = <span className="pill">…</span>;
  else if (!open) head = <span className="pill lock">🔒 Tipps gesperrt</span>;
  else {
    const left = (lock ?? 0) - now;
    head = <span className={`pill ${left < 3_600_000 ? "live" : ""}`}>⏱ Tippschluss in {formatCountdown(left)}</span>;
  }

  const pts = tipPoints({ ...match, myTip: tip ? { match_id: match.id, score1: tip[0], score2: tip[1] } : null });

  return (
    <div className="card mb-3">
      <div className="mb-3 flex items-center justify-between text-[12.5px] text-muted">
        <span>{match.round.name}{match.scheduled_at ? ` · ${formatTime(match.scheduled_at)} Uhr` : ""}</span>
        {head}
      </div>

      <div className="grid grid-cols-[1fr_auto_1fr] items-center gap-2">
        <Side p={match.p1} win={p1won} />
        <div className="min-w-[86px] text-center text-[30px] font-extrabold tabular-nums tracking-widest">
          {match.status === "scheduled"
            ? match.scheduled_at ? formatTime(match.scheduled_at) : "–"
            : `${match.score1 ?? 0}:${match.score2 ?? 0}`}
          <small className="block text-[11px] font-semibold tracking-normal text-muted">
            {match.status === "live" ? "Sets" : `Best of ${bestOf} Sets`}
          </small>
        </div>
        <Side p={match.p2} win={p2won} />
      </div>

      {open ? (
        <>
          <div className="mt-3.5 grid gap-1.5" style={{ gridTemplateColumns: `repeat(${Math.min(options.length, 8)}, 1fr)` }}>
            {options.map(([a, b]) => (
              <button key={`${a}-${b}`} disabled={pending} onClick={() => choose(a, b)}
                className={`chip ${tip?.[0] === a && tip?.[1] === b ? "sel" : ""}`}>
                {a}:{b}
              </button>
            ))}
          </div>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-line pt-3 text-[13px]">
            <span className="text-muted">
              {msg ? <b className={msg.ok ? "text-green" : "text-red"}>{msg.text}</b>
                : tip ? <>Dein Tipp: <b className="text-white">{tip[0]}:{tip[1]}</b> · änderbar bis {lock && formatTime(new Date(lock).toISOString())}</>
                : <b className="text-red">Noch kein Tipp abgegeben</b>}
            </span>
            <span className="text-dim">{match.tipCount} getippt</span>
          </div>
        </>
      ) : now !== null && (
        <>
          <div className="mt-3 flex items-center justify-between border-t border-dashed border-line pt-3 text-[13px]">
            <span className="text-muted">
              {tip ? <>Dein Tipp: <b className="text-white">{tip[0]}:{tip[1]}</b></> : <span className="text-red">Kein Tipp</span>}
            </span>
            {pts !== null ? <span className={`pts p${pts}`}>+{pts} Pkt</span>
              : match.status === "live" ? <span className="pts p2">läuft…</span> : <span className="pts p0">–</span>}
          </div>
          {match.dist && match.p1 && match.p2 && (
            <div className="mt-3">
              <div className="flex h-2 overflow-hidden rounded-md bg-card2">
                <i style={{ width: `${match.dist[0]}%`, background: "var(--green)" }} />
                <i style={{ width: `${match.dist[1]}%`, background: "var(--blue)" }} />
              </div>
              <div className="mt-1.5 flex justify-between text-xs text-muted">
                <span>{match.dist[0]}% tippen {lastName(match.p1.name)}</span>
                <span>{match.dist[1]}% {lastName(match.p2.name)}</span>
              </div>
            </div>
          )}
        </>
      )}
    </div>
  );
}
