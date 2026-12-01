"use client";
import { useState, useTransition } from "react";
import { saveBonusTip } from "@/app/actions";
import { BONUS_CATEGORIES, eligiblePlayers, type BonusCategory } from "@/lib/bonus";
import type { BonusData } from "@/lib/data";
import type { Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { PlayerPicker } from "./PlayerPicker";
import { formatCountdown, useNow } from "./useNow";

type MyTip = { player_ids: number[]; number_value: number | null };

export function BonusSection({ data }: { data: BonusData }) {
  const now = useNow();
  const [tips, setTips] = useState<Record<string, MyTip>>(data.myTips);
  const [msg, setMsg] = useState<{ cat: string; ok: boolean; text: string } | null>(null);
  const [picker, setPicker] = useState<{ cat: BonusCategory; slot: number } | null>(null);
  const [pending, start] = useTransition();

  const locked = data.lockAt !== null && now !== null && now >= data.lockAt;
  const byId = new Map(data.players.map((p) => [p.id, p]));
  const totalBonus = Object.values(data.myPoints).reduce((s, x) => s + x, 0);

  function save(cat: BonusCategory, next: MyTip) {
    const prev = tips[cat.id];
    setTips((t) => ({ ...t, [cat.id]: next }));
    start(async () => {
      const r = await saveBonusTip(cat.id, next.player_ids, next.number_value);
      if (r.ok) setMsg({ cat: cat.id, ok: true, text: "Gespeichert ✓" });
      else {
        setTips((t) => ({ ...t, [cat.id]: prev ?? { player_ids: [], number_value: null } }));
        setMsg({ cat: cat.id, ok: false, text: r.error });
      }
    });
  }

  function pick(cat: BonusCategory, slot: number, p: Player | null) {
    const ids = [...(tips[cat.id]?.player_ids ?? [])];
    if (p) ids[slot] = p.id; else ids.splice(slot, 1);
    save(cat, { player_ids: ids.filter((x) => x !== undefined && x !== null), number_value: null });
    setPicker(null);
  }

  return (
    <div>
      {/* Kopf: Tippschluss bzw. Punkte */}
      {locked ? (
        <div className="card mb-3 flex items-center justify-between">
          <span className="pill lock">🔒 Bonustipps gesperrt</span>
          <span className="text-sm text-muted">Deine Bonuspunkte: <b className="text-lg text-white">{totalBonus}</b></span>
        </div>
      ) : (
        <div className="lockbar mb-3">
          <div className="flex-1">
            <div className="text-xs font-bold tracking-wide text-muted">TIPPSCHLUSS BONUSTIPPS</div>
            <div className="text-[20px] font-extrabold tabular-nums">
              {data.lockAt === null ? "30 min vor dem 1. Spiel" : now === null ? "…" : formatCountdown(data.lockAt - now)}
            </div>
            <div className="text-[13px] text-muted">Danach sind alle Bonustipps fix.</div>
          </div>
        </div>
      )}

      {data.players.length === 0 && (
        <div className="card mb-3 text-center text-sm text-muted">Die Spielerliste kommt nach der Auslosung – dann kannst du hier tippen.</div>
      )}

      {BONUS_CATEGORIES.map((cat) => {
        const tip = tips[cat.id] ?? { player_ids: [], number_value: null };
        const status = data.statuses[cat.id];
        const pts = data.myPoints[cat.id];
        const pool = eligiblePlayers(data.players, cat.filter);
        const maxPts = cat.kind === "estimate" ? cat.exactPoints ?? cat.points : cat.points * cat.picks;
        const dist = data.distribution[cat.id];

        return (
          <div key={cat.id} className="card mb-3">
            <div className="mb-1 flex items-start justify-between gap-2">
              <b className="text-[15px]">{cat.emoji} {cat.label}</b>
              {status?.decided && pts !== undefined
                ? <span className={`pts ${pts > 0 ? "p4" : "p0"}`}>+{pts} Pkt</span>
                : status?.decided ? <span className="pts p0">entschieden</span>
                : <span className="pill">bis {maxPts} Pkt</span>}
            </div>
            <p className="mb-3 text-xs leading-snug text-muted">{cat.hint}</p>

            {cat.kind === "estimate" ? (
              <EstimateInput value={tip.number_value} locked={locked} pending={pending}
                actual={status?.decided ? status.actual : null}
                onSave={(v) => save(cat, { player_ids: [], number_value: v })} />
            ) : (
              <div className={`grid gap-2 ${cat.picks > 1 ? "grid-cols-2" : "grid-cols-1"}`}>
                {Array.from({ length: cat.picks }, (_, slot) => {
                  const p = tip.player_ids[slot] !== undefined ? byId.get(tip.player_ids[slot]) ?? null : null;
                  const correct = p && status?.decided ? status.correct.includes(p.id) : null;
                  return (
                    <button key={slot} disabled={locked || pool.length === 0}
                      onClick={() => setPicker({ cat, slot })}
                      className={`flex min-h-[58px] items-center gap-2.5 rounded-xl border px-2.5 py-2 text-left transition
                        ${p ? "border-line bg-card2" : "border-dashed border-[#3a4252] bg-transparent"}
                        ${correct === true ? "!border-green" : correct === false ? "opacity-60" : ""}
                        ${!locked ? "hover:border-green" : ""}`}>
                      {p ? (
                        <>
                          <PlayerAvatar player={p} size={40} />
                          <div className="min-w-0 flex-1">
                            <b className="block text-sm leading-tight break-words">{p.name}</b>
                            <small className="text-xs text-muted">{p.country_code} · #{p.world_rank ?? "–"}</small>
                          </div>
                          {correct === true && <span className="text-green">✓</span>}
                          {correct === false && <span className="text-red">✗</span>}
                        </>
                      ) : (
                        <span className={`w-full text-center text-sm font-bold ${locked ? "text-dim" : "text-green"}`}>
                          {locked ? "kein Tipp" : cat.picks > 1 ? `+ Platz ${slot + 1} wählen` : "+ Spieler wählen"}
                        </span>
                      )}
                    </button>
                  );
                })}
              </div>
            )}

            {msg?.cat === cat.id && <p className={`mt-2 text-xs font-bold ${msg.ok ? "text-green" : "text-red"}`}>{msg.text}</p>}

            {locked && dist && dist.length > 0 && (
              <div className="mt-3 border-t border-dashed border-line pt-2.5 text-xs text-muted">
                <span className="font-bold">Tipps der Runde: </span>
                {dist.slice(0, 6).map((d) => `${d.label} (${d.count})`).join(" · ")}
              </div>
            )}
          </div>
        );
      })}

      {picker && (
        <PlayerPicker
          title={`${picker.cat.emoji} ${picker.cat.label}${picker.cat.picks > 1 ? ` – Platz ${picker.slot + 1}` : ""}`}
          players={eligiblePlayers(data.players, picker.cat.filter)}
          selectedId={tips[picker.cat.id]?.player_ids[picker.slot] ?? null}
          takenIds={(tips[picker.cat.id]?.player_ids ?? []).filter((_, i) => i !== picker.slot)}
          onPick={(p) => pick(picker.cat, picker.slot, p)}
          onClear={() => pick(picker.cat, picker.slot, null)}
          onClose={() => setPicker(null)}
        />
      )}
    </div>
  );
}

function EstimateInput({ value, locked, pending, actual, onSave }: {
  value: number | null; locked: boolean; pending: boolean; actual: number | null; onSave: (v: number | null) => void;
}) {
  const [v, setV] = useState(value?.toString() ?? "");
  const dirty = v !== (value?.toString() ?? "");
  if (locked) {
    return (
      <div className="flex items-center justify-between rounded-xl bg-card2 px-3 py-2.5 text-sm">
        <span>Dein Tipp: <b className="text-white">{value ?? "–"}</b></span>
        {actual !== null && <span className="text-muted">Tatsächlich: <b className="text-white">{actual}</b></span>}
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <input className="input text-center text-lg font-extrabold tabular-nums" inputMode="numeric" placeholder="Deine Schätzung"
        value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 4))} />
      <button className="btn" disabled={pending || !dirty} onClick={() => onSave(v === "" ? null : Number(v))}>
        {dirty ? "Speichern" : value !== null ? "✓" : "Speichern"}
      </button>
    </div>
  );
}
