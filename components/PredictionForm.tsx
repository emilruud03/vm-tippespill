import type { Match, Prediction } from "@/lib/types";
import { savePredictionAction } from "@/app/actions/app-actions";

export function PredictionForm({
  match,
  prediction,
  locked,
  returnTo
}: {
  match: Match;
  prediction?: Prediction;
  locked: boolean;
  returnTo: string;
}) {
  const showAdvancingTeam = match.stage !== "Gruppespill";

  return (
    <form action={savePredictionAction} className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <input type="hidden" name="match_id" value={match.id} />
      <input type="hidden" name="return_to" value={returnTo} />

      <div className="grid grid-cols-2 gap-3">
        <label className="grid gap-1 text-sm font-medium">
          {match.home_team}
          <input
            className="input"
            type="number"
            min="0"
            name="predicted_home_score"
            defaultValue={prediction?.predicted_home_score ?? ""}
            disabled={locked}
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          {match.away_team}
          <input
            className="input"
            type="number"
            min="0"
            name="predicted_away_score"
            defaultValue={prediction?.predicted_away_score ?? ""}
            disabled={locked}
            required
          />
        </label>
        {showAdvancingTeam ? (
          <label className="col-span-2 grid gap-1 text-sm font-medium">
            Går videre
            <select
              className="input"
              name="predicted_advancing_team"
              defaultValue={prediction?.predicted_advancing_team ?? ""}
              disabled={locked}
              required
            >
              <option value="">Velg lag</option>
              <option value={match.home_team}>{match.home_team}</option>
              <option value={match.away_team}>{match.away_team}</option>
            </select>
          </label>
        ) : null}
      </div>

      <button className="button" disabled={locked}>
        {locked ? "Låst" : "Lagre tipping"}
      </button>
    </form>
  );
}
