import { formatDate, formatDateTime } from "@/lib/format";
import { matchIsEditable, predictionLockAt } from "@/lib/rules";
import { PredictionForm } from "@/components/PredictionForm";
import { StatusBadge } from "@/components/StatusBadge";
import { getCompetitionData, requireUserProfile } from "@/lib/data";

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
    <main className="page-shell grid gap-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Din tipping</p>
        <h1 className="mt-1 text-3xl font-bold">Personlig tippeoversikt</h1>
        <p className="mt-2 text-ink/70">Du kan lagre og endre tipping frem til fristen før kampstart.</p>
      </section>

      {params?.error ? (
        <p className="rounded-md bg-brick/10 px-3 py-2 text-sm text-brick">{params.error}</p>
      ) : null}

      {matches.length === 0 ? (
        <section className="card">
          <p className="text-ink/70">Ingen tippekamper er koblet til deg ennå.</p>
        </section>
      ) : null}

      {[...groups.entries()].map(([group, groupMatches]) => (
        <section key={group} className="grid gap-3">
          <h2 className="text-xl font-bold">{group}</h2>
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
                <article key={match.id} id={match.id} className="card grid gap-4">
                  <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                    <div>
                      <h3 className="text-lg font-bold">
                        {match.home_team} - {match.away_team}
                      </h3>
                      <p className="text-sm text-ink/70">
                        {formatDateTime(match.kickoff_at)} · Låses {formatDateTime(lockAt)}
                      </p>
                    </div>
                    <div className="flex flex-wrap gap-2">
                      <StatusBadge status={match.status} />
                      <span className="inline-flex rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold">
                        {prediction ? "Tippet" : "Ikke tippet"}
                      </span>
                      <span className="inline-flex rounded-full bg-ink/5 px-2.5 py-1 text-xs font-semibold">
                        {editable ? "Åpen" : "Låst"}
                      </span>
                    </div>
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
