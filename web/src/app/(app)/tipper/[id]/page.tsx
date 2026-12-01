import { Check, ChevronLeft, Lock, X } from "lucide-react";
import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayerAvatar, UserAvatar } from "@/components/Avatar";
import { CategoryIcon } from "@/components/CategoryIcon";
import { TippenTabs } from "@/components/TippenTabs";
import { BONUS_CATEGORIES } from "@/lib/bonus";
import { getTipperDetail, type TipperDetail } from "@/lib/data";
import { lastName } from "@/lib/names";

const fmt = (iso: string | null) =>
  iso ? new Date(iso).toLocaleString("de-DE", { weekday: "short", day: "2-digit", month: "2-digit", hour: "2-digit", minute: "2-digit", timeZone: "Europe/Vienna" }) : "Termin offen";

export default async function TipperPage({ params, searchParams }: {
  params: Promise<{ id: string }>;
  searchParams: Promise<{ [key: string]: string | string[] | undefined }>;
}) {
  const [{ id }, sp] = await Promise.all([params, searchParams]);
  const d = await getTipperDetail(id);
  if (!d) notFound();

  return (
    <div className="mx-auto max-w-[720px]">
      <Link href="/tabelle" className="mx-1 mb-2 inline-flex items-center gap-1 text-sm text-text-2 hover:text-text">
        <ChevronLeft size={16} strokeWidth={1.5} aria-hidden="true" /> Tabelle
      </Link>

      <div className="card mb-4 flex items-center gap-4">
        <UserAvatar name={d.user.name} url={d.user.avatar_url} size={56} />
        <div className="min-w-0 flex-1">
          <span className="block truncate text-lg font-medium">{d.user.name}{d.isMe ? " (du)" : ""}</span>
          <span className="meta">{d.rank ? `${d.rank}. Platz` : "–"}</span>
        </div>
        <div className="flex items-end gap-4 text-center">
          <div><div className="text-[11px] text-muted">S</div><span className="num text-text-2">{d.gamePoints}</span></div>
          <div><div className="text-[11px] text-muted">B</div><span className="num text-text-2">{d.bonusPoints}</span></div>
          <div><div className="text-[11px] text-muted">Gesamt</div><span className="num text-2xl leading-none font-medium">{d.total}</span></div>
        </div>
      </div>

      <TippenTabs
        initial={sp.tab === "bonus" ? "bonus" : "games"}
        openBonus={0}
        games={<Games d={d} />}
        bonus={<Bonus d={d} />}
      />
    </div>
  );
}

function Games({ d }: { d: TipperDetail }) {
  return (
    <div>
      {d.games.length === 0 && (
        <div className="card text-center text-sm text-text-2">Noch keine Spiele mit sichtbaren Tipps</div>
      )}
      {d.games.map(({ match: m, tip, points }) => {
        const finished = m.status === "finished";
        return (
          <div key={m.id} className={`row !items-center ${m.status === "live" ? "!border-neg/50" : ""}`}>
            <div className="min-w-0 flex-1">
              <div className="meta mb-0.5 flex items-center gap-2">
                <span>{m.round.name} · {fmt(m.scheduled_at)}</span>
                {m.status === "live" && <span className="status live">Live</span>}
              </div>
              <div className="text-sm leading-tight font-medium">
                {m.p1 ? lastName(m.p1.name) : "offen"} <span className="text-muted">–</span> {m.p2 ? lastName(m.p2.name) : "offen"}
              </div>
              <div className="meta mt-0.5">
                Tipp <span className="num text-text">{tip ? `${tip.score1}:${tip.score2}` : "–"}</span>
                {(finished || m.status === "live") && m.score1 !== null && <> · Ergebnis <span className="num text-text">{m.score1}:{m.score2}</span></>}
              </div>
            </div>
            {points !== null ? <span className={`pts ${points > 0 ? "hit" : ""}`}>+{points}</span>
              : m.status === "live" ? <span className="meta">läuft</span>
              : <span className="meta">{tip ? "offen" : "–"}</span>}
          </div>
        );
      })}
      {d.hiddenGames > 0 && !d.isMe && (
        <p className="meta mt-4 flex items-center justify-center gap-1.5 text-center">
          <Lock size={14} strokeWidth={1.5} aria-hidden="true" />
          Tipps für {d.hiddenGames} noch offene Spiele bleiben bis zum Tippschluss geheim
        </p>
      )}
    </div>
  );
}

function Bonus({ d }: { d: TipperDetail }) {
  if (!d.bonusVisible) {
    return (
      <div className="card flex items-center justify-center gap-2 text-center text-sm text-text-2">
        <Lock size={16} strokeWidth={1.5} aria-hidden="true" />
        Die Bonustipps von {d.user.name} bleiben bis zum Tippschluss geheim
      </div>
    );
  }
  const byId = new Map(d.players.map((p) => [p.id, p]));
  return (
    <div>
      {BONUS_CATEGORIES.map((c) => {
        const b = d.bonus.find((x) => x.categoryId === c.id)!;
        return (
          <div key={c.id} className="card mb-2 !p-3">
            <div className="mb-2 flex items-center justify-between gap-2">
              <span className="flex items-center gap-2 text-sm font-medium"><CategoryIcon id={c.id} /> {c.label}</span>
              {b.points !== null
                ? <span className={`pts ${b.points > 0 ? "hit" : ""}`}>+{b.points}</span>
                : <span className="meta">offen</span>}
            </div>
            {c.kind === "estimate" ? (
              <div className="text-sm text-text-2">
                Tipp <span className="num text-text">{b.number_value ?? "–"}</span>
                {b.status.decided && b.status.actual !== null && <> · Tatsächlich <span className="num text-text">{b.status.actual}</span></>}
              </div>
            ) : b.player_ids.length === 0 ? (
              <div className="meta">kein Tipp</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {b.player_ids.map((pid) => {
                  const p = byId.get(pid) ?? null;
                  const ok = b.status.decided ? b.status.correct.includes(pid) : null;
                  return (
                    <div key={pid} className={`flex items-center gap-2 rounded-lg border bg-raised py-1 pr-2.5 pl-1 text-sm ${ok === true ? "border-pos" : "border-line"} ${ok === false ? "opacity-50" : ""}`}>
                      <PlayerAvatar player={p} size={28} />
                      <span className="font-medium">{p?.name ?? "?"}</span>
                      {ok === true && <Check size={14} strokeWidth={1.5} className="text-pos" aria-label="richtig" />}
                      {ok === false && <X size={14} strokeWidth={1.5} className="text-neg" aria-label="falsch" />}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="card mt-3 flex items-center justify-between">
        <span className="font-medium">Bonuspunkte gesamt</span>
        <span className="num text-xl font-medium">{d.bonusPoints}</span>
      </div>
    </div>
  );
}
