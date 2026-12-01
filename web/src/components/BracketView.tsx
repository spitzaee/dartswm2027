"use client";
import { useState } from "react";
import { BRACKET_ROUNDS, sectionOf, type RoundId, type Slot } from "@/lib/bracket";
import type { Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { formatTime } from "./useNow";

type Tab = RoundId | "final";

export function BracketView({ bracket, initial, myPicks }: {
  bracket: Record<RoundId, Slot[]>;
  initial: RoundId;
  myPicks: { champion: number[]; semis: number[] };
}) {
  const [tab, setTab] = useState<Tab>(initial);

  return (
    <div>
      <div className="sticky top-[64px] z-10 -mx-1 mb-3 flex gap-1 overflow-x-auto rounded-xl border border-line bg-card p-1">
        {BRACKET_ROUNDS.map((r) => (
          <button key={r.id} onClick={() => setTab(r.id)}
            className={`shrink-0 rounded-lg px-3 py-2 text-[13px] font-bold ${tab === r.id ? "bg-card2 text-white" : "text-muted"}`}>
            {r.short}
          </button>
        ))}
        <button onClick={() => setTab("final")}
          className={`shrink-0 rounded-lg px-3 py-2 text-[13px] font-bold ${tab === "final" ? "bg-card2 text-white" : "text-muted"}`}>
          🏆 Endrunde
        </button>
      </div>

      <Legend />

      {tab === "final" ? <FinalTree bracket={bracket} myPicks={myPicks} /> : <RoundList round={tab} slots={bracket[tab]} myPicks={myPicks} />}
    </div>
  );
}

function Legend() {
  return (
    <div className="mb-3 flex flex-wrap gap-x-4 gap-y-1 px-1 text-[11px] text-muted">
      <span><span className="mr-1 inline-block h-2.5 w-1 rounded bg-gold align-middle" />dein Weltmeister-Tipp</span>
      <span><span className="mr-1 inline-block h-2.5 w-1 rounded bg-green align-middle" />dein Halbfinal-Tipp</span>
      <span>(1) = Setzplatz</span>
    </div>
  );
}

function RoundList({ round, slots, myPicks }: { round: RoundId; slots: Slot[]; myPicks: { champion: number[]; semis: number[] } }) {
  const meta = BRACKET_ROUNDS.find((r) => r.id === round)!;
  const done = slots.filter((s) => s.winnerId).length;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1 text-xs text-muted">
        <span><b className="text-white">{meta.name}</b> · Best of {2 * meta.setsToWin - 1} Sets</span>
        <span>{done}/{slots.length} entschieden</span>
      </div>
      {slots.map((s, i) => {
        const sec = sectionOf(round, s.pos);
        const header = sec > 0 && slots.length > 8 && (i === 0 || sectionOf(round, slots[i - 1].pos) !== sec);
        return (
          <div key={s.pos}>
            {header && <div className="section-title !mt-4">Sektion {sec}</div>}
            <SlotCard slot={s} myPicks={myPicks} />
          </div>
        );
      })}
    </div>
  );
}

function SlotCard({ slot, myPicks, compact }: { slot: Slot; myPicks: { champion: number[]; semis: number[] }; compact?: boolean }) {
  const m = slot.match;
  const status = m?.status;
  return (
    <div className={`mb-2 overflow-hidden rounded-xl border bg-card ${status === "live" ? "border-red/60" : "border-line"}`}>
      {!compact && (
        <div className="flex items-center justify-between border-b border-line px-2.5 py-1 text-[11px] text-muted">
          <span>#{slot.pos}{m?.scheduled_at ? ` · ${new Date(m.scheduled_at).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit" })} ${formatTime(m.scheduled_at)}` : " · Termin offen"}</span>
          {status === "live" ? <span className="font-bold text-red">● LIVE</span> : status === "finished" ? <span>beendet</span> : null}
        </div>
      )}
      <Row p={slot.p1} label={slot.p1Label} score={m?.score1 ?? null} slot={slot} myPicks={myPicks} compact={compact} />
      <div className="border-t border-line" />
      <Row p={slot.p2} label={slot.p2Label} score={m?.score2 ?? null} slot={slot} myPicks={myPicks} compact={compact} />
    </div>
  );
}

function Row({ p, label, score, slot, myPicks, compact }: {
  p: Player | null; label: string; score: number | null; slot: Slot; myPicks: { champion: number[]; semis: number[] }; compact?: boolean;
}) {
  const won = p && slot.winnerId === p.id;
  const lost = p && slot.winnerId !== null && slot.winnerId !== p.id;
  const champ = p && myPicks.champion.includes(p.id);
  const semi = p && myPicks.semis.includes(p.id);
  const bar = champ ? "shadow-[inset_3px_0_0_var(--gold)]" : semi ? "shadow-[inset_3px_0_0_var(--green)]" : "";
  return (
    <div className={`flex items-center gap-2 px-2.5 ${compact ? "py-1.5" : "py-2"} ${bar} ${lost ? "opacity-45" : ""}`}>
      {p ? <PlayerAvatar player={p} size={compact ? 24 : 30} /> : <div className="h-[24px] w-[24px] rounded-lg bg-card2" />}
      <div className="min-w-0 flex-1 leading-tight">
        {p ? (
          <span className={`text-[13px] ${won ? "font-extrabold text-white" : "font-semibold"}`}>
            {p.name}
            {p.world_rank !== null && p.world_rank <= 32 && <span className="ml-1 text-[11px] font-normal text-muted">({p.world_rank})</span>}
          </span>
        ) : <span className="text-[12px] italic text-dim">{label}</span>}
        {!compact && p?.country_code && <span className="ml-1.5 text-[10px] text-dim">{p.country_code}</span>}
      </div>
      <b className={`w-5 text-right tabular-nums ${won ? "text-green" : "text-muted"}`}>{score ?? ""}</b>
    </div>
  );
}

function FinalTree({ bracket, myPicks }: { bracket: Record<RoundId, Slot[]>; myPicks: { champion: number[]; semis: number[] } }) {
  const cols: { id: RoundId; name: string }[] = [
    { id: "r4", name: "Achtelfinale" }, { id: "qf", name: "Viertelfinale" }, { id: "sf", name: "Halbfinale" }, { id: "f", name: "Finale" },
  ];
  const final = bracket.f[0];
  const champion = final.winnerId ? (final.p1?.id === final.winnerId ? final.p1 : final.p2) : null;
  return (
    <div>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3">
        {cols.map((c) => (
          <div key={c.id} className="flex min-w-[200px] flex-col justify-around gap-2">
            <div className="text-center text-[11px] font-bold tracking-wide text-muted uppercase">{c.name}</div>
            {bracket[c.id].map((s) => <SlotCard key={s.pos} slot={s} myPicks={myPicks} compact />)}
          </div>
        ))}
      </div>
      <p className="mb-3 text-center text-xs text-dim">← wischen →</p>
      <div className="rounded-2xl border border-gold/45 bg-gradient-to-b from-gold/15 to-card p-4 text-center">
        <div className="text-xs font-bold tracking-widest text-muted">🏆 WELTMEISTER 2027</div>
        {champion ? (
          <div className="mt-2 flex flex-col items-center gap-2">
            <PlayerAvatar player={champion} size={84} />
            <b className="text-lg">{champion.name}</b>
          </div>
        ) : <div className="mt-2 text-sm text-muted">wird am 3. Jänner gekürt</div>}
      </div>
    </div>
  );
}
