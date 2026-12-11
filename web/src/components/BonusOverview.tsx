import { Check } from "lucide-react";
import type { OverviewCategory, OverviewPick, OverviewTipper } from "@/lib/data";
import { PlayerAvatar, UserAvatar } from "./Avatar";

/** Bonustipps aller Tipper: je Kategorie die getippten Spieler mit ihren Tippern.
 *  Spieler, die in der Kategorie nicht mehr gewinnen können, werden durchgestrichen. */
export function BonusCategoryCard({ cat, index, meId }: { cat: OverviewCategory; index: number; meId?: string }) {
  return (
    <section className="card mb-4" aria-labelledby={`cat-${cat.id}`}>
      <div className="num text-[12px] text-muted">Kategorie {index + 1} · {cat.points}</div>
      <h2 id={`cat-${cat.id}`} className="mt-1 text-xl leading-tight font-semibold">{cat.label}</h2>
      {cat.estimates.length || cat.picks.length ? null : <p className="meta mt-3">Keine Tipps in dieser Kategorie</p>}
      {cat.picks.length > 0 && <PickList cat={cat} meId={meId} />}
      {cat.estimates.length > 0 && <EstimateList cat={cat} meId={meId} />}
    </section>
  );
}

function PickList({ cat, meId }: { cat: OverviewCategory; meId?: string }) {
  const single = cat.id !== "semis";
  const voters = Math.max(1, ...cat.picks.map((p) => p.tippers.length + (p.except?.length ?? 0)));
  return (
    <div className="mt-3">
      {cat.picks.map((pk, i) => (
        <div key={pk.player.id} className={`flex items-center gap-3 py-2.5 ${i > 0 ? "border-t border-line" : ""} ${pk.state === "dead" ? "opacity-45" : ""}`}>
          <PlayerAvatar player={pk.player} size={44} />
          <div className="min-w-0 flex-1">
            <div className="flex items-baseline gap-1.5">
              <span className={`text-[15px] font-medium ${pk.state === "dead" ? "line-through" : ""}`}>{pk.player.name}</span>
              <span className="meta shrink-0">{pk.player.world_rank ? `Nr. ${pk.player.world_rank}` : "ohne Rang"}</span>
              {pk.state === "correct" && <Check size={15} strokeWidth={2} className="shrink-0 self-center text-pos" aria-label="richtig" />}
            </div>
            {single && (
              <div className="mt-1.5 h-1.5 rounded-full bg-raised">
                <div className="h-full rounded-full bg-accent" style={{ width: `${(pk.tippers.length / voters) * 100}%` }} />
              </div>
            )}
            <Chips pick={pk} meId={meId} />
          </div>
          <span className="num w-7 text-right text-xl">{pk.tippers.length}</span>
        </div>
      ))}
    </div>
  );
}

function Chips({ pick, meId }: { pick: OverviewPick; meId?: string }) {
  const tone = pick.state === "correct" ? "border-pos/60 bg-pos/10" : "border-line bg-raised";
  return (
    <div className="mt-1.5 flex flex-wrap gap-1.5">
      {pick.except ? (
        <>
          <span className={`flex h-7 items-center rounded-full border px-2.5 text-xs font-medium ${tone}`}>{pick.except.length ? "Alle außer" : `Alle ${pick.tippers.length}`}</span>
          {pick.except.map((t) => <Chip key={t.user_id} t={t} me={t.user_id === meId} className="border-dashed border-line-strong text-muted line-through" />)}
        </>
      ) : (
        pick.tippers.map((t) => <Chip key={t.user_id} t={t} me={t.user_id === meId} className={tone} />)
      )}
    </div>
  );
}

function Chip({ t, me, className }: { t: OverviewTipper; me: boolean; className: string }) {
  return (
    <span className={`flex h-7 max-w-full items-center gap-1.5 rounded-full border pr-2.5 pl-0.5 text-xs ${className} ${me ? "!border-[var(--me-border)]" : ""}`}>
      <UserAvatar name={t.name} url={t.avatar_url} size={22} />
      <span className="truncate">{t.name}</span>
    </span>
  );
}

function EstimateList({ cat, meId }: { cat: OverviewCategory; meId?: string }) {
  const max = Math.max(...cat.estimates.map((e) => e.value), cat.actual ?? 0, 1);
  const pct = (v: number) => `${(v / max) * 100}%`;
  const fmt = (v: number) => v.toLocaleString("de-DE", { maximumFractionDigits: 1 });
  return (
    <div className="mt-2">
      <p className="meta mb-3 leading-snug">{cat.hint}</p>
      <div className="relative">
        {cat.estimates.map((e, i) => (
          <div key={e.tipper.user_id}
            className={`grid grid-cols-[minmax(0,9rem)_1fr_3.5rem] items-center gap-3 py-2 ${i > 0 ? "border-t border-line" : ""} ${e.dead ? "opacity-45" : ""}`}>
            <span className={`flex min-w-0 items-center gap-2 text-sm ${e.tipper.user_id === meId ? "font-semibold" : ""}`}>
              <UserAvatar name={e.tipper.name} url={e.tipper.avatar_url} size={22} />
              <span className={`truncate ${e.dead ? "line-through" : ""}`}>{e.tipper.name}</span>
            </span>
            <span className="relative h-3 rounded-full bg-raised">
              <span className={`absolute inset-y-0 left-0 rounded-full ${e.points ? "bg-pos" : "border border-line bg-card"}`} style={{ width: pct(e.value) }} />
              {cat.actual !== null && <span className="absolute -inset-y-2 w-0.5 bg-neg" style={{ left: pct(cat.actual) }} aria-hidden="true" />}
            </span>
            <span className="num text-right text-base">{e.value}{e.points ? <span className="ml-1 text-xs text-pos">+{e.points}</span> : null}</span>
          </div>
        ))}
      </div>
      {cat.actual !== null && (
        <p className="meta mt-2 flex items-center gap-1.5"><span className="inline-block h-3 w-0.5 bg-neg" aria-hidden="true" />
          {cat.decided ? "Endstand" : "Aktueller Stand"}: <span className="num text-text">{cat.actual}</span>
        </p>
      )}
      <div className="mt-3 grid grid-cols-2 gap-3">
        <div className="rounded-[10px] bg-raised px-3 py-2.5"><div className="meta">Schnitt der Runde</div><div className="num mt-1 text-xl">{cat.avg !== null ? fmt(cat.avg) : "–"}</div></div>
        <div className="rounded-[10px] bg-raised px-3 py-2.5"><div className="meta">Median</div><div className="num mt-1 text-xl">{cat.median !== null ? fmt(cat.median) : "–"}</div></div>
      </div>
    </div>
  );
}
