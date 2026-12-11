import { Lock } from "lucide-react";
import { BonusCategoryCard } from "@/components/BonusOverview";
import { getBonusOverview } from "@/lib/data";

export default async function BonusPage() {
  const data = await getBonusOverview();

  return (
    <div className="mx-auto max-w-[720px]">
      <h1 className="page-title">Bonustipps</h1>
      {!data.visible ? (
        <div className="card flex items-center gap-3 text-sm text-text-2">
          <Lock size={16} strokeWidth={1.5} aria-hidden="true" />
          Die Bonustipps aller {data.tipperCount} Tipper sind ab dem ersten Spiel sichtbar.
        </div>
      ) : (
        <>
          <p className="meta mb-4">Durchgestrichen = kann in dieser Kategorie nicht mehr gewinnen · ✓ = schon richtig</p>
          {data.categories.map((c, i) => <BonusCategoryCard key={c.id} cat={c} index={i} meId={data.meId} />)}
        </>
      )}
    </div>
  );
}
