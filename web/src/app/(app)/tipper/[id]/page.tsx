import Link from "next/link";
import { notFound } from "next/navigation";
import { PlayerAvatar, UserAvatar } from "@/components/Avatar";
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
    <>
      <Link href="/tabelle" className="mx-1 mb-2 inline-block text-sm text-muted">← Tabelle</Link>

      <div className="card mb-3 flex items-center gap-4">
        <UserAvatar name={d.user.name} url={d.user.avatar_url} size={64} />
        <div className="min-w-0 flex-1">
          <b className="block truncate text-xl">{d.user.name}{d.isMe ? " (du)" : ""}</b>
          <span className="text-sm text-muted">{d.rank ? `${d.rank}. Platz` : "–"} · {d.exactHits} exakte Tipps</span>
        </div>
        <div className="flex items-end gap-3 text-center">
          <div><div className="text-[10px] font-bold text-muted">S</div><b className="tabular-nums">{d.gamePoints}</b></div>
          <div><div className="text-[10px] font-bold text-muted">B</div><b className="tabular-nums">{d.bonusPoints}</b></div>
          <div><div className="text-[10px] font-bold text-muted">GESAMT</div><b className="text-2xl tabular-nums">{d.total}</b></div>
        </div>
      </div>

      <TippenTabs
        initial={sp.tab === "bonus" ? "bonus" : "games"}
        openBonus={0}
        games={<Games d={d} />}
        bonus={<Bonus d={d} />}
      />
    </>
  );
}

function Games({ d }: { d: TipperDetail }) {
  return (
    <div>
      {d.games.length === 0 && (
        <div className="card text-center text-sm text-muted">Noch keine Spiele mit sichtbaren Tipps.</div>
      )}
      {d.games.map(({ match: m, tip, points }) => {
        const finished = m.status === "finished";
        return (
          <div key={m.id} className={`row !items-start text-sm ${m.status === "live" ? "!border-red/60" : ""}`}>
            <div className="min-w-0 flex-1">
              <div className="mb-0.5 text-[11px] text-muted">
                {m.round.name} · {fmt(m.scheduled_at)}
                {m.status === "live" && <b className="ml-1 text-red">● LIVE</b>}
              </div>
              <div className="font-bold leading-tight">
                {m.p1 ? lastName(m.p1.name) : "offen"} <span className="text-muted">–</span> {m.p2 ? lastName(m.p2.name) : "offen"}
              </div>
              <div className="mt-0.5 text-xs text-muted">
                Tipp: <b className="text-white">{tip ? `${tip.score1}:${tip.score2}` : "–"}</b>
                {(finished || m.status === "live") && m.score1 !== null && <> · Ergebnis: <b className="text-white">{m.score1}:{m.score2}</b></>}
              </div>
            </div>
            {points !== null ? <span className={`pts p${points}`}>+{points}</span>
              : m.status === "live" ? <span className="pts p2">läuft</span>
              : <span className="pts p0">{tip ? "offen" : "–"}</span>}
          </div>
        );
      })}
      {d.hiddenGames > 0 && !d.isMe && (
        <p className="mt-3 text-center text-xs text-dim">
          🔒 Tipps für {d.hiddenGames} noch offene Spiele sind bis zum jeweiligen Tippschluss geheim.
        </p>
      )}
    </div>
  );
}

function Bonus({ d }: { d: TipperDetail }) {
  if (!d.bonusVisible) {
    return (
      <div className="card text-center text-sm text-muted">
        🔒 Die Bonustipps von {d.user.name} sind bis zum Tippschluss (30 min vor dem ersten WM-Spiel) geheim.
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
            <div className="mb-1.5 flex items-center justify-between gap-2">
              <b className="text-sm">{c.emoji} {c.label}</b>
              {b.points !== null
                ? <span className={`pts ${b.points > 0 ? "p4" : "p0"}`}>+{b.points}</span>
                : <span className="pill">offen</span>}
            </div>
            {c.kind === "estimate" ? (
              <div className="text-sm text-muted">
                Tipp: <b className="text-white">{b.number_value ?? "–"}</b>
                {b.status.decided && b.status.actual !== null && <> · Tatsächlich: <b className="text-white">{b.status.actual}</b></>}
              </div>
            ) : b.player_ids.length === 0 ? (
              <div className="text-sm text-dim">kein Tipp</div>
            ) : (
              <div className="flex flex-wrap gap-2">
                {b.player_ids.map((pid) => {
                  const p = byId.get(pid) ?? null;
                  const ok = b.status.decided ? b.status.correct.includes(pid) : null;
                  return (
                    <div key={pid} className={`flex items-center gap-2 rounded-xl bg-card2 py-1 pr-2.5 pl-1 text-sm ${ok === true ? "ring-1 ring-green" : ok === false ? "opacity-50" : ""}`}>
                      <PlayerAvatar player={p} size={28} />
                      <span className="font-semibold">{p?.name ?? "?"}</span>
                      {ok === true && <span className="text-green">✓</span>}
                      {ok === false && <span className="text-red">✗</span>}
                    </div>
                  );
                })}
              </div>
            )}
          </div>
        );
      })}
      <div className="card mt-3 flex items-center justify-between">
        <b>Bonuspunkte gesamt</b>
        <b className="text-xl tabular-nums">{d.bonusPoints}</b>
      </div>
    </div>
  );
}
