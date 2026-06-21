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
    <form action={savePredictionAction} className="grid gap-4 lg:grid-cols-[1fr_auto] lg:items-end">
      <input type="hidden" name="match_id" value={match.id} />
      <input type="hidden" name="return_to" value={returnTo} />

      <div className="grid gap-3 sm:grid-cols-[1fr_auto_1fr] sm:items-end">
        <label className="grid gap-1 text-sm font-medium">
          <span className="truncate">{match.home_team}</span>
          <input
            className="input score-input"
            type="number"
            min="0"
            name="predicted_home_score"
            defaultValue={prediction?.predicted_home_score ?? ""}
            disabled={locked}
            required
          />
        </label>
        <span className="hidden pb-3 text-2xl font-bold text-ink/30 sm:block">-</span>
        <label className="grid gap-1 text-sm font-medium">
          <span className="truncate">{match.away_team}</span>
          <input
            className="input score-input"
            type="number"
            min="0"
            name="predicted_away_score"
            defaultValue={prediction?.predicted_away_score ?? ""}
            disabled={locked}
            required
          />
        </label>
        {showAdvancingTeam ? (
          <label className="grid gap-1 text-sm font-medium sm:col-span-3">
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

      <button className="button w-full lg:w-auto" disabled={locked}>
        {locked ? "Låst" : "Lagre tipping"}
      </button>
    </form>
  );
}
