"use client";
import { X } from "lucide-react";
import { useEffect, useMemo, useState } from "react";
import type { Player } from "@/lib/types";
import { PlayerAvatar } from "./Avatar";

/** Auswahlliste als Bottom-Sheet: tippen = auswählen. */
export function PlayerPicker({ title, players, selectedId, takenIds, onPick, onClear, onClose }: {
  title: string;
  players: Player[];
  selectedId: number | null;
  takenIds: number[];       // in anderen Plätzen derselben Kategorie schon gewählt
  onPick: (p: Player) => void;
  onClear: () => void;
  onClose: () => void;
}) {
  const [q, setQ] = useState("");
  const list = useMemo(() => {
    const s = q.trim().toLowerCase();
    return s ? players.filter((p) => `${p.name} ${p.nickname ?? ""} ${p.country_code ?? ""}`.toLowerCase().includes(s)) : players;
  }, [q, players]);

  useEffect(() => {
    const onKey = (e: KeyboardEvent) => e.key === "Escape" && onClose();
    window.addEventListener("keydown", onKey);
    document.body.style.overflow = "hidden";
    return () => { window.removeEventListener("keydown", onKey); document.body.style.overflow = ""; };
  }, [onClose]);

  return (
    <div className="fixed inset-0 z-50 flex items-end justify-center bg-black/60 backdrop-blur-sm" onClick={onClose}>
      <div className="flex max-h-[85dvh] w-full max-w-[480px] flex-col rounded-t-[20px] border border-line bg-card pb-[env(safe-area-inset-bottom)]"
        onClick={(e) => e.stopPropagation()} role="dialog" aria-label={title}>
        <div className="mx-auto mt-2.5 mb-3 h-[5px] w-11 rounded-full bg-line" />
        <div className="flex items-center justify-between px-5">
          <b className="text-lg">{title}</b>
          <button onClick={onClose} className="text-muted hover:text-text" aria-label="Schließen"><X size={20} strokeWidth={1.5} /></button>
        </div>
        {players.length > 8 && (
          <div className="px-5 pt-3">
            <input className="input" placeholder="Spieler suchen" value={q} onChange={(e) => setQ(e.target.value)} />
          </div>
        )}
        <div className="mt-3 flex-1 overflow-y-auto px-3 pb-4">
          {list.length === 0 && <p className="py-8 text-center text-sm text-muted">Keine Spieler gefunden.</p>}
          {list.map((p) => {
            const taken = takenIds.includes(p.id);
            const sel = p.id === selectedId;
            return (
              <button key={p.id} disabled={taken} onClick={() => onPick(p)}
                className={`mb-1 flex w-full items-center gap-3 rounded-[10px] px-3 py-2 text-left transition-colors ${sel ? "bg-raised ring-1 ring-accent" : "hover:bg-card"} ${taken ? "opacity-35" : ""}`}>
                <PlayerAvatar player={p} size={44} />
                <div className="flex-1">
                  <b className="text-[15px]">{p.name}</b>
                  <small className="block text-xs text-muted">
                    {p.country_code} · #{p.world_rank ?? "–"}{p.nickname ? ` · ${p.nickname}` : ""}{p.is_debutant ? " · Debütant" : ""}{p.is_female ? " · Spielerin" : ""}
                  </small>
                </div>
                {sel && <span className="text-accent-text">gewählt</span>}
                {taken && <span className="text-xs text-muted">schon gewählt</span>}
              </button>
            );
          })}
        </div>
        {selectedId !== null && (
          <div className="border-t border-line px-5 py-3">
            <button onClick={onClear} className="w-full rounded-xl bg-raised py-2.5 text-sm font-medium text-neg">Auswahl entfernen</button>
          </div>
        )}
      </div>
    </div>
  );
}
