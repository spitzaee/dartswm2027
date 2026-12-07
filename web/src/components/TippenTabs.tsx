"use client";
import { Target, Trophy } from "lucide-react";
import { useState } from "react";

/** Zwei Reiter: Spiele | Bonustipps. Beide Inhalte kommen fertig vom Server. */
export function TippenTabs({ games, bonus, openBonus, initial = "games", bonusLabel = "Bonustipps" }: {
  games: React.ReactNode; bonus: React.ReactNode; openBonus: number; initial?: "games" | "bonus"; bonusLabel?: string;
}) {
  const [tab, setTab] = useState<"games" | "bonus">(initial);
  return (
    <>
      <div className="seg sticky top-[calc(72px+env(safe-area-inset-top))] z-10 mb-4">
        <button onClick={() => setTab("games")} className={tab === "games" ? "on" : ""}>
          <Target size={16} strokeWidth={1.5} aria-hidden="true" /> Spiele
        </button>
        <button onClick={() => setTab("bonus")} className={tab === "bonus" ? "on" : ""}>
          <Trophy size={16} strokeWidth={1.5} aria-hidden="true" /> {bonusLabel}
          {openBonus > 0 && <span className="num text-xs text-accent-text">{openBonus} offen</span>}
        </button>
      </div>
      <div hidden={tab !== "games"}>{games}</div>
      <div hidden={tab !== "bonus"}>{bonus}</div>
    </>
  );
}
