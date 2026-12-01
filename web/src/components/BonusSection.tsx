"use client";
import { Check, Lock, Plus, X } from "lucide-react";
import { useState, useTransition } from "react";
import { saveBonusTip } from "@/app/actions";
import { BONUS_CATEGORIES, eligiblePlayers, type BonusCategory } from "@/lib/bonus";
import type { BonusData } from "@/lib/data";
import type { Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";
import { CategoryIcon } from "./CategoryIcon";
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
      if (r.ok) setMsg({ cat: cat.id, ok: true, text: "Gespeichert" });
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
      {locked ? (
        <div className="card mb-4 flex items-center justify-between">
          <span className="status"><Lock size={14} strokeWidth={1.5} aria-hidden="true" /> Bonustipps gesperrt</span>
          <span className="text-sm text-text-2">Deine Bonuspunkte <span className="num ml-1 text-lg text-text">{totalBonus}</span></span>
        </div>
      ) : (
        <div className="card mb-4">
          <div className="text-[13px] text-text-2">Tippschluss Bonustipps</div>
          <div className={`mt-1 text-xl font-medium ${data.lockAt === null ? "" : "num"}`}>
            {data.lockAt === null ? "30 Minuten vor dem ersten Spiel" : now === null ? " " : formatCountdown(data.lockAt - now)}
          </div>
          <div className="meta mt-1">Danach sind alle Bonustipps fix</div>
        </div>
      )}

      {data.players.length === 0 && (
        <div className="card mb-3 text-center text-sm text-text-2">Die Spielerliste kommt nach der Auslosung</div>
      )}

      <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-4">
        {BONUS_CATEGORIES.map((cat) => {
          const tip = tips[cat.id] ?? { player_ids: [], number_value: null };
          const status = data.statuses[cat.id];
          const pts = data.myPoints[cat.id];
          const pool = eligiblePlayers(data.players, cat.filter);
          const maxPts = cat.kind === "estimate" ? cat.exactPoints ?? cat.points : cat.points * cat.picks;
          const dist = data.distribution[cat.id];

          return (
            <div key={cat.id} className={`card mb-3 ${cat.picks > 1 ? "min-[900px]:col-span-2" : ""}`}>
              <div className="mb-1 flex items-center justify-between gap-2">
                <span className="flex items-center gap-2 text-[15px] font-medium">
                  <CategoryIcon id={cat.id} /> {cat.label}
                </span>
                {status?.decided && pts !== undefined
                  ? <span className={`pts ${pts > 0 ? "hit" : ""}`}>+{pts} Pkt</span>
                  : status?.decided ? <span className="meta">entschieden</span>
                  : <span className="meta">bis <span className="num">{maxPts}</span> Pkt</span>}
              </div>
              <p className="meta mb-3 leading-snug">{cat.hint}</p>

              {cat.kind === "estimate" ? (
                <EstimateInput value={tip.number_value} locked={locked} pending={pending}
                  actual={status?.decided ? status.actual : null}
                  onSave={(v) => save(cat, { player_ids: [], number_value: v })} />
              ) : (
                <div className={`grid gap-2 ${cat.picks > 1 ? "grid-cols-2 min-[900px]:grid-cols-4" : "grid-cols-1"}`}>
                  {Array.from({ length: cat.picks }, (_, slot) => {
                    const p = tip.player_ids[slot] !== undefined ? byId.get(tip.player_ids[slot]) ?? null : null;
                    const correct = p && status?.decided ? status.correct.includes(p.id) : null;
                    return (
                      <button key={slot} disabled={locked || pool.length === 0}
                        onClick={() => setPicker({ cat, slot })}
                        className={`flex min-h-[56px] items-center gap-3 rounded-[10px] border px-3 py-2 text-left transition-colors
                          ${p ? "border-line bg-raised" : "border-dashed border-line-strong"}
                          ${correct === true ? "!border-pos" : correct === false ? "opacity-50" : ""}
                          ${!locked ? "hover:border-accent" : ""}`}>
                        {p ? (
                          <>
                            <PlayerAvatar player={p} size={40} />
                            <div className="min-w-0 flex-1">
                              <span className="block text-sm leading-tight font-medium break-words">{p.name}</span>
                              <span className="meta">{p.country_code}{p.world_rank ? ` · Nr. ${p.world_rank}` : ""}</span>
                            </div>
                            {correct === true && <Check size={16} strokeWidth={1.5} className="text-pos" aria-label="richtig" />}
                            {correct === false && <X size={16} strokeWidth={1.5} className="text-neg" aria-label="falsch" />}
                          </>
                        ) : (
                          <span className={`flex w-full items-center justify-center gap-2 text-sm ${locked ? "text-muted" : "text-text-2"}`}>
                            {locked ? "kein Tipp" : <><Plus size={16} strokeWidth={1.5} aria-hidden="true" />{cat.picks > 1 ? `Platz ${slot + 1}` : "Spieler wählen"}</>}
                          </span>
                        )}
                      </button>
                    );
                  })}
                </div>
              )}

              {msg?.cat === cat.id && <p className={`mt-2 text-xs ${msg.ok ? "text-pos" : "text-neg"}`}>{msg.text}</p>}

              {locked && dist && dist.length > 0 && (
                <div className="meta mt-3 border-t border-line pt-3">
                  Tipps der Runde: {dist.slice(0, 6).map((d) => `${d.label} (${d.count})`).join(" · ")}
                </div>
              )}
            </div>
          );
        })}
      </div>

      {picker && (
        <PlayerPicker
          title={`${picker.cat.label}${picker.cat.picks > 1 ? ` – Platz ${picker.slot + 1}` : ""}`}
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
      <div className="flex items-center justify-between rounded-[10px] bg-raised px-3 py-2 text-sm text-text-2">
        <span>Dein Tipp <span className="num text-text">{value ?? "–"}</span></span>
        {actual !== null && <span>Tatsächlich <span className="num text-text">{actual}</span></span>}
      </div>
    );
  }
  return (
    <div className="flex gap-2">
      <input className="input num text-center text-base" inputMode="numeric" placeholder="Deine Schätzung" aria-label="Deine Schätzung"
        value={v} onChange={(e) => setV(e.target.value.replace(/\D/g, "").slice(0, 4))} />
      <button className={dirty || value === null ? "btn" : "btn-2"} disabled={pending || !dirty} onClick={() => onSave(v === "" ? null : Number(v))}>
        {dirty || value === null ? "Speichern" : <><Check size={16} strokeWidth={1.5} aria-hidden="true" /> Gespeichert</>}
      </button>
    </div>
  );
}
