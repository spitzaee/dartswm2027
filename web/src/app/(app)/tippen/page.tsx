import { BonusSection } from "@/components/BonusSection";
import { MatchCard } from "@/components/MatchCard";
import { TippenTabs } from "@/components/TippenTabs";
import { BONUS_CATEGORIES } from "@/lib/bonus";
import { getBonusData, getMatches } from "@/lib/data";

const dayKey = (iso: string | null) =>
  iso ? new Date(iso).toLocaleDateString("de-DE", { weekday: "long", day: "2-digit", month: "2-digit", timeZone: "Europe/Vienna" }) : "Termin offen";

export default async function TippenPage() {
  const matches = await getMatches();
  const bonus = await getBonusData(matches);

  const groups = new Map<string, typeof matches>();
  for (const m of matches) groups.set(dayKey(m.scheduled_at), [...(groups.get(dayKey(m.scheduled_at)) ?? []), m]);

  // offene Bonus-Plätze (für das rote Zählerchen am Reiter)
  const bonusOpen = bonus.locked ? 0 : BONUS_CATEGORIES.reduce((n, c) => {
    const t = bonus.myTips[c.id];
    return n + (c.kind === "estimate" ? (t?.number_value == null ? 1 : 0) : c.picks - (t?.player_ids.length ?? 0));
  }, 0);

  const games = (
    <>
      {matches.length === 0 && (
        <div className="card text-center text-text-2">Noch keine Spiele angesetzt</div>
      )}
      {[...groups].map(([day, list]) => (
        <section key={day}>
          <div className="section-title">{day}</div>
          <div className="min-[900px]:grid min-[900px]:grid-cols-2 min-[900px]:gap-x-4">
            {list.map((m) => <MatchCard key={m.id} match={m} />)}
          </div>
        </section>
      ))}
      <p className="meta mt-6 text-center">
        Tippschluss: jeweils 30 min vor angesetzter Startzeit · 4 Pkt exakt · 2 Pkt richtiger Sieger
      </p>
    </>
  );

  return (
    <>
      <h1 className="page-title">Tippen</h1>
      <TippenTabs games={games} bonus={<BonusSection data={bonus} />} openBonus={bonusOpen} />
    </>
  );
}
