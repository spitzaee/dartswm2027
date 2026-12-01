"use client";
import { useState } from "react";

/** Zwei Reiter: Spiele | Bonustipps. Beide Inhalte kommen fertig vom Server. */
export function TippenTabs({ games, bonus, openBonus, initial = "games", bonusLabel = "🏆 Bonustipps" }: {
  games: React.ReactNode; bonus: React.ReactNode; openBonus: number; initial?: "games" | "bonus"; bonusLabel?: string;
}) {
  const [tab, setTab] = useState<"games" | "bonus">(initial);
  const btn = (k: "games" | "bonus", label: React.ReactNode) => (
    <button onClick={() => setTab(k)}
      className={`flex flex-1 items-center justify-center gap-2 rounded-[9px] px-2.5 py-2 text-[13px] font-bold ${tab === k ? "bg-card2 text-white" : "text-muted"}`}>
      {label}
    </button>
  );
  return (
    <>
      <div className="sticky top-[64px] z-10 mb-3.5 flex rounded-xl border border-line bg-card p-1">
        {btn("games", "🎯 Spiele")}
        {btn("bonus", <>{bonusLabel}{openBonus > 0 && <span className="rounded-full bg-red px-1.5 text-[11px] leading-[17px] text-white">{openBonus}</span>}</>)}
      </div>
      <div hidden={tab !== "games"}>{games}</div>
      <div hidden={tab !== "bonus"}>{bonus}</div>
    </>
  );
}
