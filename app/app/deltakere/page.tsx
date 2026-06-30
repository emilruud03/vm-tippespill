import { formatDateTime } from "@/lib/format";
import { getCompetitionData, pointsForUser, requireUserProfile } from "@/lib/data";
import type { MatchPredictionStatus } from "@/lib/types";
import { DetailMetric, EmptyState, PageHeader, SectionHeader } from "@/components/AppUI";

export default async function ParticipantsPage() {
  const { supabase } = await requireUserProfile();
  const data = await getCompetitionData();
  const pointsByKey = new Map(
    data.predictionScores.map((score) => [`${score.match_id}:${score.user_id}`, score.points])
  );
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
    <main className="page-shell grid gap-7">
      <PageHeader
        eyebrow="Deltakere"
        title="Alle deltakere"
        description="Før kampstart vises bare om folk har tippet. Etter kampstart vises konkrete tips."
      />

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
                <div className="flex items-start justify-between gap-3">
                  <h2 className="min-w-0 break-words text-xl font-bold leading-tight">{profile.display_name}</h2>
                  <div className="shrink-0 text-right">
                    <p className="text-2xl font-bold leading-none text-grass">{points.totalPoints}</p>
                    <p className="mt-1 text-xs text-ink/55">poeng</p>
                  </div>
                </div>
                <dl className="mt-4 grid grid-cols-2 gap-2 text-sm">
                  <DetailMetric label="Følgelag" value={participant?.followed_team ?? "Ikke satt"} />
                  <DetailMetric label="VM-vinner" value={participant?.champion_prediction ?? "Ikke satt"} />
                  <DetailMetric label="Tippekamper" value={matchIds.length} />
                  <DetailMetric label="Tippet på" value={predictions.length} />
                </dl>
              </article>
            );
          })}
      </section>

      <section className="grid gap-3">
        <SectionHeader title="Tips fra andre" />
        {statusByMatch.length === 0 ? (
          <EmptyState title="Ingen kamper ennå" description="Når kamper er lagt inn, kan du se tipsstatus her." />
        ) : null}
        {statusByMatch.map(({ match, statuses }) => (
          <details key={match.id} className="card">
            <summary className="cursor-pointer list-none focus:outline-none focus:ring-4 focus:ring-grass/20">
              <span className="grid gap-1 sm:grid-cols-[1fr_auto] sm:items-center">
                <span className="break-words font-bold">
                  {match.home_team} - {match.away_team}
                </span>
                <span className="text-sm text-ink/65">{formatDateTime(match.kickoff_at)}</span>
              </span>
            </summary>
            <div className="mt-4 grid gap-2">
              {statuses.length === 0 ? <p className="text-sm text-ink/70">Ingen kan tippe på kampen.</p> : null}
              {statuses.map((status) => (
                <div
                  key={status.user_id}
                  className="grid gap-1 rounded-md border border-line bg-paper/40 px-3 py-2 text-sm sm:grid-cols-[1fr_auto] sm:items-center"
                >
                  <span className="break-words font-semibold">{status.display_name}</span>
                  <span className="flex items-center gap-2 leading-5 text-ink/75 sm:justify-end sm:text-right">
                    <span>{renderPredictionStatus(match.home_team, match.away_team, status)}</span>
                    {pointsByKey.has(`${match.id}:${status.user_id}`) ? (
                      <span className="shrink-0 rounded-full bg-grass/10 px-2 py-0.5 text-xs font-bold text-grass">
                        {pointsByKey.get(`${match.id}:${status.user_id}`)} p
                      </span>
                    ) : null}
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
