import { BracketView } from "@/components/BracketView";
import { buildBracket, currentRound } from "@/lib/bracket";
import { getBonusData, getMatches } from "@/lib/data";

export default async function BaumPage() {
  const matches = await getMatches();
  const bonus = await getBonusData(matches);
  const bracket = buildBracket(matches);

  const empty = matches.length === 0;
  return (
    <>
      <h2 className="mx-1 mt-1.5 mb-3.5 text-[22px] font-extrabold">Turnierbaum</h2>
      {empty ? (
        <div className="card text-center">
          <div className="mb-2 text-4xl">🎯</div>
          <b>Noch keine Spiele angelegt</b>
          <p className="mt-1 text-sm text-muted">Sobald die Auslosung importiert ist, erscheint hier der komplette Baum.</p>
        </div>
      ) : (
        <BracketView
          bracket={bracket}
          initial={currentRound(bracket)}
          myPicks={{
            champion: bonus.myTips.champion?.player_ids ?? [],
            semis: bonus.myTips.semis?.player_ids ?? [],
          }}
        />
      )}
    </>
  );
}
