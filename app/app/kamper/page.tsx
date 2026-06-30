import Link from "next/link";
import { formatDateTime, scoreLabel } from "@/lib/format";
import { isNorwayMatch, matchIsEditable } from "@/lib/rules";
import { StatusBadge } from "@/components/StatusBadge";
import { getCompetitionData, requireUserProfile } from "@/lib/data";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import { EmptyState, FilterChip, InfoPill, PageHeader } from "@/components/AppUI";

type PageProps = {
  searchParams?: Promise<{ filter?: string }>;
};

const filters = [
  { value: "upcoming", label: "Kommende kamper" },
  { value: "all", label: "Alle kamper" },
  { value: "mine", label: "Mine tippekamper" },
  { value: "norway", label: "Norge" },
  { value: "follow", label: "Mitt følgelag" },
  { value: "missing", label: "Ikke tippet" },
  { value: "finished", label: "Ferdige kamper" }
];

export default async function MatchesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const filter = params?.filter ?? "upcoming";
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
  const lockMinutes = data.settings?.prediction_lock_minutes_before_kickoff ?? 60;
  const now = new Date();
  const participant = data.participants.find((candidate) => candidate.user_id === profile.id);
  const userMatchIds = new Set(
    data.matchParticipants.filter((link) => link.user_id === profile.id).map((link) => link.match_id)
  );
  const predictedMatchIds = new Set(
    data.predictions
      .filter((prediction) => prediction.user_id === profile.id)
      .map((prediction) => prediction.match_id)
  );
  const matches = data.matches.filter((match) => {
    if (filter === "upcoming") {
      return match.status !== "finished" && match.status !== "cancelled";
    }

    if (filter === "mine") {
      return userMatchIds.has(match.id);
    }

    if (filter === "norway") {
      return isNorwayMatch({
        homeTeam: match.home_team,
        awayTeam: match.away_team
      });
    }

    if (filter === "follow") {
      return (
        participant != null &&
        [match.home_team.toLowerCase(), match.away_team.toLowerCase()].includes(
          participant.followed_team.toLowerCase()
        )
      );
    }

    if (filter === "missing") {
      return userMatchIds.has(match.id) && !predictedMatchIds.has(match.id);
    }

    if (filter === "finished") {
      return match.status === "finished";
    }

    return true;
  });

  const profileNameById = new Map(
    data.profiles.filter((candidate) => candidate.role === "user").map((candidate) => [candidate.id, candidate.display_name])
  );
  const participantsByMatch = new Map<string, string[]>();

  for (const link of data.matchParticipants) {
    const displayName = profileNameById.get(link.user_id);

    if (!displayName) {
      continue;
    }

    const names = participantsByMatch.get(link.match_id) ?? [];
    names.push(displayName);
    participantsByMatch.set(link.match_id, names);
  }

  for (const [matchId, names] of participantsByMatch.entries()) {
    participantsByMatch.set(matchId, [...new Set(names)].sort((a, b) => a.localeCompare(b, "nb-NO")));
  }

  const linksByMatch = new Map<string, string[]>();

  for (const link of data.matchParticipants) {
    const existing = linksByMatch.get(link.match_id) ?? [];
    existing.push(link.user_id);
    linksByMatch.set(link.match_id, existing);
  }

  const serviceRole = createServiceRoleClient();
  const matchIds = matches.map((match) => match.id);
  const { data: allPredictions } = matchIds.length
    ? await serviceRole
        .from("predictions")
        .select(
          "match_id,user_id,predicted_home_score,predicted_away_score,predicted_advancing_team"
        )
        .in("match_id", matchIds)
    : { data: [] };
  const predictionsByKey = new Map(
    (allPredictions ?? []).map((prediction) => [
      `${prediction.match_id}:${prediction.user_id}`,
      prediction
    ])
  );

  const statusByMatchEntries = matches.map((match) => {
      const isNorway = isNorwayMatch({ homeTeam: match.home_team, awayTeam: match.away_team });
      const visibleForOthers = predictionIsVisible(
        {
          kickoffAt: new Date(match.kickoff_at),
          status: match.status,
          isNorwayMatch: isNorway
        },
        now,
        lockMinutes
      );
      const userIds = [...new Set(linksByMatch.get(match.id) ?? [])];
      const statuses = userIds
        .map((userId) => {
          const prediction = predictionsByKey.get(`${match.id}:${userId}`);
          const hasPredicted = prediction != null;
          const canSeePrediction = hasPredicted && (userId === profile.id || visibleForOthers);

          return {
            user_id: userId,
            display_name: profileNameById.get(userId) ?? "Ukjent",
            has_predicted: hasPredicted,
            prediction_visible: canSeePrediction,
            predicted_home_score: canSeePrediction ? (prediction?.predicted_home_score ?? null) : null,
            predicted_away_score: canSeePrediction ? (prediction?.predicted_away_score ?? null) : null,
            predicted_advancing_team: canSeePrediction
              ? (prediction?.predicted_advancing_team ?? null)
              : null
          };
        })
        .sort((a, b) => a.display_name.localeCompare(b.display_name, "nb-NO"));

      return [match.id, statuses] as const;
    });
  const statusByMatch = new Map(statusByMatchEntries);

  return (
    <main className="page-shell grid gap-7">
      <PageHeader
        eyebrow="Kamper"
        title="Alle kamper"
        description="Se hele kampoversikten, finn dine tippekamper og sjekk hvem som har levert tips."
      />

      <nav className="-mx-4 flex gap-2 overflow-x-auto px-4 pb-1 sm:mx-0 sm:flex-wrap sm:overflow-visible sm:px-0" aria-label="Kampfilter">
        {filters.map((item) => (
          <FilterChip
            key={item.value}
            href={`/app/kamper?filter=${item.value}`}
            active={filter === item.value}
          >
            {item.label}
          </FilterChip>
        ))}
      </nav>

      <section className="grid gap-3">
        {matches.length === 0 ? (
          <EmptyState title="Ingen kamper passer filteret" description="Prøv et annet filter for å se flere kamper." />
        ) : null}
        {matches.map((match) => {
          const canPredict = userMatchIds.has(match.id);
          const isNorway = isNorwayMatch({ homeTeam: match.home_team, awayTeam: match.away_team });
          const editable = matchIsEditable(
            { kickoffAt: new Date(match.kickoff_at), status: match.status },
            now,
            lockMinutes
          );
          const linkedParticipants = participantsByMatch.get(match.id) ?? [];
          const statuses = statusByMatch.get(match.id) ?? [];
          const hasPredicted = predictedMatchIds.has(match.id);

          return (
            <article key={match.id} className="card grid gap-4 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="min-w-0">
                <div className="flex flex-wrap items-center gap-2">
                  <StatusBadge status={match.status} />
                  <InfoPill>{match.stage}</InfoPill>
                  {match.group_name ? <InfoPill>Gruppe {match.group_name}</InfoPill> : null}
                  {canPredict ? (
                    <InfoPill tone={hasPredicted ? "grass" : "sun"}>
                      {hasPredicted ? "Du har tippet" : "Du mangler tips"}
                    </InfoPill>
                  ) : null}
                  {isNorway ? <InfoPill tone="fjord">Norge</InfoPill> : null}
                </div>

                <div className="mt-3 grid gap-3 sm:grid-cols-[1fr_auto] sm:items-start">
                  <div className="min-w-0">
                    <h2 className="text-xl font-bold leading-tight">
                      {match.home_team} - {match.away_team}
                    </h2>
                    <p className="mt-1 text-sm leading-6 text-ink/70">{formatDateTime(match.kickoff_at)}</p>
                  </div>
                  <div className="rounded-md bg-ink/[0.035] px-3 py-2 text-sm sm:text-right">
                    <p className="text-xs font-medium uppercase tracking-wide text-ink/50">Resultat</p>
                    <p className="mt-1 font-bold">{scoreLabel(match.home_score, match.away_score)}</p>
                  </div>
                </div>

                {match.advancing_team ? (
                  <p className="mt-3 inline-flex items-center gap-1.5 rounded-md bg-grass/10 px-3 py-2 text-xs font-semibold leading-5 text-grass">
                    {match.advancing_team} gikk videre
                  </p>
                ) : null}

                {isNorway ? (
                  <p className="mt-3 rounded-md bg-fjord/10 px-3 py-2 text-xs leading-5 text-fjord">
                    På Norge-kamper vises andres tips 1 time før kampstart.
                  </p>
                ) : null}

                <details className="mt-3 rounded-md border border-line bg-paper/60 p-3 text-sm">
                  <summary className="cursor-pointer list-none font-semibold text-ink/80 focus:outline-none focus:ring-4 focus:ring-grass/20">
                    Se deltakere og tips
                  </summary>
                  <div className="mt-3 grid gap-3">
                    <p className="text-xs leading-5 text-ink/70">
                      Tippekamp for: {linkedParticipants.length ? linkedParticipants.join(", ") : "Ingen"}
                    </p>
                    <div className="grid gap-1.5">
                      {statuses.length === 0 ? (
                        <p className="text-xs text-ink/70">Ingen tilknyttede deltakere.</p>
                      ) : (
                        statuses.map((status) => (
                          <div
                            key={status.user_id}
                            className="grid gap-1 rounded-md border border-line bg-white px-3 py-2 sm:grid-cols-[1fr_auto] sm:items-center"
                          >
                            <span className="break-words font-semibold">{status.display_name}</span>
                            <span className="text-xs leading-5 text-ink/75 sm:text-right">
                              {renderPredictionStatus(match.home_team, match.away_team, status)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </details>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row lg:w-44 lg:flex-col">
                {canPredict ? (
                  editable ? (
                    <Link className="button w-full" href={`/app/tips#${match.id}`}>
                      Tipp på kampen
                    </Link>
                  ) : (
                    <span className="button pointer-events-none w-full opacity-60" aria-disabled="true">
                      Tipping låst
                    </span>
                  )
                ) : (
                  <span className="inline-flex min-h-11 items-center justify-center rounded-md bg-ink/5 px-3 py-2 text-center text-sm font-semibold text-ink/70">
                    Ikke en av dine tippekamper
                  </span>
                )}
              </div>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function renderPredictionStatus(
  homeTeam: string,
  awayTeam: string,
  status: {
    has_predicted: boolean;
    prediction_visible: boolean;
    predicted_home_score: number | null;
    predicted_away_score: number | null;
    predicted_advancing_team: string | null;
  }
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

function predictionIsVisible(
  match: { kickoffAt: Date; status: string; isNorwayMatch: boolean },
  now: Date,
  lockMinutes: number
) {
  if (!match.isNorwayMatch) {
    return true;
  }

  if (match.status === "live" || match.status === "finished" || match.status === "cancelled") {
    return true;
  }

  const lockAt = new Date(match.kickoffAt.getTime() - lockMinutes * 60_000);
  return now.getTime() >= lockAt.getTime();
}
