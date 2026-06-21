import Link from "next/link";
import clsx from "clsx";
import { formatDateTime, scoreLabel } from "@/lib/format";
import { isNorwayMatch, matchIsEditable } from "@/lib/rules";
import { StatusBadge } from "@/components/StatusBadge";
import { getCompetitionData, requireUserProfile } from "@/lib/data";
import { createServiceRoleClient } from "@/lib/supabase/admin";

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
    <main className="page-shell grid gap-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Kamper</p>
        <h1 className="mt-1 text-3xl font-bold">Alle kamper</h1>
        <p className="mt-2 text-ink/70">Du ser hele kampoversikten, også kamper du ikke kan tippe på.</p>
      </section>

      <nav className="flex flex-wrap gap-2">
        {filters.map((item) => (
          <Link
            key={item.value}
            href={`/app/kamper?filter=${item.value}`}
            className={clsx("button-secondary", filter === item.value && "border-grass text-grass")}
          >
            {item.label}
          </Link>
        ))}
      </nav>

      <section className="grid gap-3">
        {matches.length === 0 ? <p className="card text-ink/70">Ingen kamper passer filteret.</p> : null}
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

          return (
            <article key={match.id} className="card grid gap-3 lg:grid-cols-[1fr_auto] lg:items-center">
              <div className="grid gap-2">
                <div className="flex flex-wrap items-center gap-2">
                  <h2 className="text-lg font-bold">
                    {match.home_team} - {match.away_team}
                  </h2>
                  <StatusBadge status={match.status} />
                </div>
                <p className="text-sm text-ink/70">
                  {formatDateTime(match.kickoff_at)} · {match.stage}
                  {match.group_name ? ` · Gruppe ${match.group_name}` : ""}
                </p>
                <p className="text-sm">
                  Resultat: <strong>{scoreLabel(match.home_score, match.away_score)}</strong>
                </p>
                {isNorway ? (
                  <p className="text-xs text-ink/70">
                    På Norge-kamper vises andres tips 1 time før kampstart.
                  </p>
                ) : null}

                <details className="rounded-md border border-line bg-ink/[0.02] p-2 text-sm">
                  <summary className="cursor-pointer list-none font-semibold text-ink/80">
                    Se deltakere og tipping
                  </summary>
                  <div className="mt-2 grid gap-2">
                    <p className="text-xs text-ink/70">
                      Tippekamp for: {linkedParticipants.length ? linkedParticipants.join(", ") : "Ingen"}
                    </p>
                    <div className="grid gap-1.5">
                      {statuses.length === 0 ? (
                        <p className="text-xs text-ink/70">Ingen tilknyttede deltakere.</p>
                      ) : (
                        statuses.map((status) => (
                          <div
                            key={status.user_id}
                            className="flex items-center justify-between gap-2 rounded-md border border-line bg-white px-2 py-1.5"
                          >
                            <span className="font-semibold">{status.display_name}</span>
                            <span className="text-right text-xs text-ink/75">
                              {renderPredictionStatus(match.home_team, match.away_team, status)}
                            </span>
                          </div>
                        ))
                      )}
                    </div>
                  </div>
                </details>
              </div>
              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                {canPredict ? (
                  editable ? (
                    <Link className="button" href={`/app/tips#${match.id}`}>
                      Tipp på kampen
                    </Link>
                  ) : (
                    <span className="button opacity-60 pointer-events-none" aria-disabled="true">
                      Tipping låst
                    </span>
                  )
                ) : (
                  <span className="rounded-md bg-ink/5 px-3 py-2 text-sm font-semibold text-ink/70">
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
