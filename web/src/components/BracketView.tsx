"use client";
import { Trophy } from "lucide-react";
import { useState } from "react";
import { BRACKET_ROUNDS, sectionOf, type RoundId, type Slot } from "@/lib/bracket";
import type { Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { formatTime } from "./useNow";

type Tab = RoundId | "final";
type Picks = { champion: number[]; semis: number[] };

export function BracketView({ bracket, initial, myPicks }: {
  bracket: Record<RoundId, Slot[]>;
  initial: RoundId;
  myPicks: Picks;
}) {
  const [tab, setTab] = useState<Tab>(initial);

  return (
    <div>
      <div className="seg sticky top-[calc(72px+env(safe-area-inset-top))] z-10 mb-3 overflow-x-auto">
        {BRACKET_ROUNDS.map((r) => (
          <button key={r.id} onClick={() => setTab(r.id)} className={`!flex-none px-3 ${tab === r.id ? "on" : ""}`}>{r.short}</button>
        ))}
        <button onClick={() => setTab("final")} className={`!flex-none px-3 ${tab === "final" ? "on" : ""}`}>Endrunde</button>
      </div>

      <div className="meta mb-3 flex flex-wrap gap-x-4 gap-y-1 px-1">
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-[3px] rounded bg-accent" />dein Weltmeister-Tipp</span>
        <span className="flex items-center gap-1.5"><i className="inline-block h-3 w-[3px] rounded bg-text-2" />dein Halbfinal-Tipp</span>
        <span>(1) Setzplatz</span>
      </div>

      {tab === "final" ? <FinalTree bracket={bracket} myPicks={myPicks} /> : <RoundList round={tab} slots={bracket[tab]} myPicks={myPicks} />}
    </div>
  );
}

function RoundList({ round, slots, myPicks }: { round: RoundId; slots: Slot[]; myPicks: Picks }) {
  const meta = BRACKET_ROUNDS.find((r) => r.id === round)!;
  const done = slots.filter((s) => s.winnerId).length;
  return (
    <div>
      <div className="mb-2 flex items-center justify-between px-1 text-[13px]">
        <span><span className="font-medium">{meta.name}</span> <span className="text-muted">· Best of {2 * meta.setsToWin - 1}</span></span>
        <span className="meta"><span className="num">{done}/{slots.length}</span> entschieden</span>
      </div>
      {groupBySection(round, slots).map(({ sec, items }) => (
        <section key={sec}>
          {sec > 0 && slots.length > 8 && <div className="section-title !mt-4">Zweig {sec}</div>}
          <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-4">
            {items.map((s) => <SlotCard key={s.pos} slot={s} myPicks={myPicks} />)}
          </div>
        </section>
      ))}
    </div>
  );
}

function groupBySection(round: RoundId, slots: Slot[]) {
  const groups: { sec: number; items: Slot[] }[] = [];
  for (const s of slots) {
    const sec = sectionOf(round, s.pos);
    const last = groups[groups.length - 1];
    if (last && last.sec === sec) last.items.push(s);
    else groups.push({ sec, items: [s] });
  }
  return groups;
}

function SlotCard({ slot, myPicks, compact }: { slot: Slot; myPicks: Picks; compact?: boolean }) {
  const m = slot.match;
  const status = m?.status;
  return (
    <div className={`mb-2 overflow-hidden rounded-xl border bg-card ${status === "live" ? "border-neg/50" : "border-line"}`}>
      {!compact && (
        <div className="meta flex items-center justify-between border-b border-line px-3 py-1.5">
          <span>
            <span className="num">#{slot.pos}</span>
            {m?.scheduled_at ? ` · ${new Date(m.scheduled_at).toLocaleDateString("de-DE", { day: "2-digit", month: "2-digit", timeZone: "Europe/Vienna" })} ${formatTime(m.scheduled_at)}` : " · Termin offen"}
          </span>
          {status === "live" ? <span className="status live">Live</span> : status === "finished" ? <span>beendet</span> : null}
        </div>
      )}
      <Row p={slot.p1} label={slot.p1Label} score={m?.score1 ?? null} slot={slot} myPicks={myPicks} compact={compact} />
      <div className="border-t border-line" />
      <Row p={slot.p2} label={slot.p2Label} score={m?.score2 ?? null} slot={slot} myPicks={myPicks} compact={compact} />
    </div>
  );
}

function Row({ p, label, score, slot, myPicks, compact }: {
  p: Player | null; label: string; score: number | null; slot: Slot; myPicks: Picks; compact?: boolean;
}) {
  const won = p && slot.winnerId === p.id;
  const lost = p && slot.winnerId !== null && slot.winnerId !== p.id;
  const champ = p && myPicks.champion.includes(p.id);
  const semi = p && myPicks.semis.includes(p.id);
  const bar = champ ? "shadow-[inset_3px_0_0_var(--accent)]" : semi ? "shadow-[inset_3px_0_0_var(--text-2)]" : "";
  return (
    <div className={`flex items-center gap-2 px-3 ${compact ? "py-1.5" : "py-2"} ${bar} ${lost ? "opacity-45" : ""}`}>
      {p ? <PlayerAvatar player={p} size={compact ? 24 : 28} /> : <div className="h-6 w-6 rounded-md bg-raised" />}
      <div className="min-w-0 flex-1 leading-tight">
        {p ? (
          <span className={`text-[13px] ${won ? "font-semibold text-text" : "text-text-2"}`}>
            {p.name}
            {p.world_rank !== null && p.world_rank <= 32 && <span className="num ml-1 text-xs text-muted">({p.world_rank})</span>}
          </span>
        ) : <span className="text-xs text-muted">{label}</span>}
        {!compact && p?.country_code && <span className="ml-1.5 text-[11px] text-muted">{p.country_code}</span>}
      </div>
      <span className={`num w-5 text-right text-sm ${won ? "text-text" : "text-muted"}`}>{score ?? ""}</span>
    </div>
  );
}

function FinalTree({ bracket, myPicks }: { bracket: Record<RoundId, Slot[]>; myPicks: Picks }) {
  const cols: { id: RoundId; name: string }[] = [
    { id: "r4", name: "Achtelfinale" }, { id: "qf", name: "Viertelfinale" }, { id: "sf", name: "Halbfinale" }, { id: "f", name: "Finale" },
  ];
  const final = bracket.f[0];
  const champion = final.winnerId ? (final.p1?.id === final.winnerId ? final.p1 : final.p2) : null;
  return (
    <div>
      <div className="-mx-4 flex gap-3 overflow-x-auto px-4 pb-3">
        {cols.map((c) => (
          <div key={c.id} className="flex min-w-[208px] flex-1 flex-col justify-around gap-2">
            <div className="meta text-center">{c.name}</div>
            {bracket[c.id].map((s) => <SlotCard key={s.pos} slot={s} myPicks={myPicks} compact />)}
          </div>
        ))}
      </div>
      <p className="meta mb-4 text-center min-[900px]:hidden">Zum Blättern seitlich wischen</p>
      <div className="card text-center">
        <div className="flex items-center justify-center gap-2 text-[13px] text-text-2">
          <Trophy size={16} strokeWidth={1.5} className="text-accent" aria-hidden="true" /> Weltmeister 2027
        </div>
        {champion ? (
          <div className="mt-3 flex flex-col items-center gap-2">
            <PlayerAvatar player={champion} size={80} />
            <span className="text-lg font-medium">{champion.name}</span>
          </div>
        ) : <div className="mt-2 text-sm text-muted">wird am 3. Jänner gekürt</div>}
      </div>
    </div>
  );
}
