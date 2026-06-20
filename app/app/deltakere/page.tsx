import { formatDateTime } from "@/lib/format";
import { getCompetitionData, pointsForUser, requireUserProfile } from "@/lib/data";
import type { MatchPredictionStatus } from "@/lib/types";

export default async function ParticipantsPage() {
  const { supabase } = await requireUserProfile();
  const data = await getCompetitionData();
  const statusByMatch = await Promise.all(
    data.matches.map(async (match) => {
      const { data: statuses } = await supabase.rpc("get_match_prediction_status", {
        target_match_id: match.id
      });

      return {
        match,
        statuses: (statuses as MatchPredictionStatus[] | null) ?? []
      };
    })
  );

  return (
    <main className="page-shell grid gap-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Deltakere</p>
        <h1 className="mt-1 text-3xl font-bold">Alle deltakere</h1>
        <p className="mt-2 text-ink/70">
          Før kampstart vises bare om folk har tippet. Etter kampstart vises konkrete tips.
        </p>
      </section>

      <section className="grid gap-3 md:grid-cols-2 xl:grid-cols-3">
        {data.profiles
          .filter((profile) => profile.role === "user")
          .map((profile) => {
            const participant = data.participants.find((candidate) => candidate.user_id === profile.id);
            const matchIds = data.matchParticipants
              .filter((link) => link.user_id === profile.id)
              .map((link) => link.match_id);
            const predictions = data.predictions.filter((prediction) => prediction.user_id === profile.id);
            const points = pointsForUser(profile.id, data.predictionScores, data.bonusScores);

            return (
              <article key={profile.id} className="card">
                <h2 className="text-xl font-bold">{profile.display_name}</h2>
                <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
                  <Metric label="Følgelag" value={participant?.followed_team ?? "Ikke satt"} />
                  <Metric label="VM-vinner" value={participant?.champion_prediction ?? "Ikke satt"} />
                  <Metric label="Tippekamper" value={matchIds.length} />
                  <Metric label="Tippet på" value={predictions.length} />
                  <Metric label="Poeng" value={points.totalPoints} />
                </dl>
              </article>
            );
          })}
      </section>

      <section className="grid gap-3">
        <h2 className="text-2xl font-bold">Tips fra andre</h2>
        {statusByMatch.length === 0 ? (
          <p className="card text-ink/70">Ingen kamper er lagt inn ennå.</p>
        ) : null}
        {statusByMatch.map(({ match, statuses }) => (
          <details key={match.id} className="card">
            <summary className="cursor-pointer list-none">
              <span className="font-bold">
                {match.home_team} - {match.away_team}
              </span>
              <span className="ml-2 text-sm text-ink/65">{formatDateTime(match.kickoff_at)}</span>
            </summary>
            <div className="mt-4 grid gap-2">
              {statuses.length === 0 ? <p className="text-sm text-ink/70">Ingen kan tippe på kampen.</p> : null}
              {statuses.map((status) => (
                <div
                  key={status.user_id}
                  className="flex items-center justify-between gap-3 rounded-md border border-line px-3 py-2 text-sm"
                >
                  <span className="font-semibold">{status.display_name}</span>
                  <span className="text-right text-ink/75">
                    {renderPredictionStatus(match.home_team, match.away_team, status)}
                  </span>
                </div>
              ))}
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}

function renderPredictionStatus(
  homeTeam: string,
  awayTeam: string,
  status: MatchPredictionStatus
) {
  if (!status.has_predicted) {
    return "Har ikke tippet";
  }

  if (!status.prediction_visible) {
    return "Har tippet";
  }

  const base = `${homeTeam} ${status.predicted_home_score}-${status.predicted_away_score} ${awayTeam}`;

  return status.predicted_advancing_team ? `${base}, ${status.predicted_advancing_team} videre` : base;
}

function Metric({ label, value }: { label: string; value: string | number }) {
  return (
    <div>
      <dt className="text-ink/60">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
