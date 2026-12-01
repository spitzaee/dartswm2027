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
      <h1 className="page-title">Turnierbaum</h1>
      {empty ? (
        <div className="card text-center">
          <span className="font-medium">Noch keine Spiele angelegt</span>
          <p className="meta mt-1">Nach dem Import der Auslosung erscheint hier der komplette Baum</p>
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
