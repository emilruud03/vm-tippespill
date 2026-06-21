import { formatDate, formatDateTime } from "@/lib/format";
import { matchIsEditable, predictionLockAt } from "@/lib/rules";
import { PredictionForm } from "@/components/PredictionForm";
import { StatusBadge } from "@/components/StatusBadge";
import { getCompetitionData, requireUserProfile } from "@/lib/data";
import { EmptyState, InfoPill, PageHeader } from "@/components/AppUI";

type PageProps = {
  searchParams?: Promise<{ error?: string }>;
};

export default async function TipsPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
  const lockMinutes = data.settings?.prediction_lock_minutes_before_kickoff ?? 60;
  const now = new Date();
  const userMatchIds = new Set(
    data.matchParticipants.filter((link) => link.user_id === profile.id).map((link) => link.match_id)
  );
  const userPredictions = data.predictions.filter((prediction) => prediction.user_id === profile.id);
  const predictionsByMatch = new Map(userPredictions.map((prediction) => [prediction.match_id, prediction]));
  const matches = data.matches.filter((match) => userMatchIds.has(match.id));
  const groups = new Map<string, typeof matches>();

  for (const match of matches) {
    const key = `${formatDate(match.kickoff_at)} · ${match.stage}`;
    groups.set(key, [...(groups.get(key) ?? []), match]);
  }

  return (
    <main className="page-shell grid gap-7">
      <PageHeader
        eyebrow="Din tipping"
        title="Personlig tippeoversikt"
        description="Lagre og endre tips frem til fristen før kampstart."
      />

      {params?.error ? (
        <p className="notice-danger">{params.error}</p>
      ) : null}

      {matches.length === 0 ? (
        <EmptyState title="Ingen tippekamper ennå" description="Når admin kobler kamper til deg, dukker de opp her." />
      ) : null}

      {[...groups.entries()].map(([group, groupMatches]) => (
        <section key={group} className="grid gap-3">
          <div className="flex items-center justify-between gap-3">
            <h2 className="text-xl font-bold leading-tight">{group}</h2>
            <InfoPill>{groupMatches.length} kamper</InfoPill>
          </div>
          <div className="grid gap-3">
            {groupMatches.map((match) => {
              const prediction = predictionsByMatch.get(match.id);
              const editable = matchIsEditable(
                { kickoffAt: new Date(match.kickoff_at), status: match.status },
                now,
                lockMinutes
              );
              const lockAt = predictionLockAt(new Date(match.kickoff_at), lockMinutes);

              return (
                <article key={match.id} id={match.id} className="card scroll-mt-32 grid gap-4">
                  <div className="grid gap-3 lg:grid-cols-[1fr_auto] lg:items-start">
                    <div className="min-w-0">
                      <div className="mb-2 flex flex-wrap gap-2">
                        <StatusBadge status={match.status} />
                        <InfoPill tone={prediction ? "grass" : "sun"}>
                          {prediction ? "Tippet" : "Ikke tippet"}
                        </InfoPill>
                        <InfoPill tone={editable ? "fjord" : "neutral"}>{editable ? "Åpen" : "Låst"}</InfoPill>
                      </div>
                      <h3 className="text-xl font-bold leading-tight">
                        {match.home_team} - {match.away_team}
                      </h3>
                      <p className="mt-1 text-sm leading-6 text-ink/70">
                        {formatDateTime(match.kickoff_at)} · Låses {formatDateTime(lockAt)}
                      </p>
                    </div>
                    <p className="rounded-md bg-ink/[0.035] px-3 py-2 text-sm font-semibold text-ink/75 lg:text-right">
                      {prediction
                        ? `${prediction.predicted_home_score}-${prediction.predicted_away_score}`
                        : "Ingen tips lagret"}
                    </p>
                  </div>

                  <PredictionForm
                    match={match}
                    prediction={prediction}
                    locked={!editable}
                    returnTo="/app/tips"
                  />
                </article>
              );
            })}
          </div>
        </section>
      ))}
    </main>
  );
}
