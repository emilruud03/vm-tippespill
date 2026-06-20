import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { matchIsEditable, predictionLockAt } from "@/lib/rules";
import { getCompetitionData, pointsForUser, requireUserProfile } from "@/lib/data";

export default async function AppDashboardPage() {
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
  const participant = data.participants.find((candidate) => candidate.user_id === profile.id);
  const userLinks = data.matchParticipants.filter((link) => link.user_id === profile.id);
  const userMatchIds = new Set(userLinks.map((link) => link.match_id));
  const eligibleMatches = data.matches.filter((match) => userMatchIds.has(match.id));
  const userPredictions = data.predictions.filter((prediction) => prediction.user_id === profile.id);
  const predictedMatchIds = new Set(userPredictions.map((prediction) => prediction.match_id));
  const lockMinutes = data.settings?.prediction_lock_minutes_before_kickoff ?? 60;
  const now = new Date();
  const editableMatches = eligibleMatches.filter((match) =>
    matchIsEditable(
      {
        kickoffAt: new Date(match.kickoff_at),
        status: match.status
      },
      now,
      lockMinutes
    )
  );
  const lockedMatches = eligibleMatches.filter(
    (match) =>
      !matchIsEditable(
        {
          kickoffAt: new Date(match.kickoff_at),
          status: match.status
        },
        now,
        lockMinutes
      )
  );
  const nextMatch = editableMatches.find((match) => !predictedMatchIds.has(match.id)) ?? editableMatches[0];
  const points = pointsForUser(profile.id, data.predictionScores, data.bonusScores);

  return (
    <main className="page-shell grid gap-6">
      <section className="grid gap-2">
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Hei, {profile.display_name}</p>
        <h1 className="text-3xl font-bold">Velkommen til VM-tipping 2026</h1>
        {participant ? (
          <p className="text-ink/70">
            Følgelag: <strong>{participant.followed_team}</strong>. VM-vinner-tips:{" "}
            <strong>{participant.champion_prediction}</strong>.
          </p>
        ) : null}
      </section>

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <Metric label="Kamper du kan tippe på" value={eligibleMatches.length} />
        <Metric label="Kamper du har tippet på" value={userPredictions.length} />
        <Metric label="Åpen tipping" value={editableMatches.length} />
        <Metric label="Låst tipping" value={lockedMatches.length} />
        <Metric label="Poeng" value={points.totalPoints} />
        <Metric label="Kamppoeng" value={points.matchPoints} />
        <Metric label="Bonuspoeng" value={points.bonusPoints} />
        <Metric label="Uten tipping" value={eligibleMatches.length - userPredictions.length} />
      </section>

      <section className="card grid gap-3">
        <div className="flex flex-col gap-1 sm:flex-row sm:items-center sm:justify-between">
          <h2 className="text-xl font-bold">Neste kamp du kan tippe på</h2>
          <Link className="button-secondary" href="/app/tips">
            Gå til tipping
          </Link>
        </div>
        {nextMatch ? (
          <div className="grid gap-1 text-sm">
            <p className="text-lg font-semibold">
              {nextMatch.home_team} - {nextMatch.away_team}
            </p>
            <p className="text-ink/70">
              {formatDateTime(nextMatch.kickoff_at)} · {nextMatch.stage}
            </p>
            <p className="text-ink/70">
              Låses {formatDateTime(predictionLockAt(new Date(nextMatch.kickoff_at), lockMinutes))}
            </p>
          </div>
        ) : (
          <p className="text-ink/70">Ingen åpne tippekamper akkurat nå.</p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link className="card hover:border-grass" href="/app/tips">
          <h2 className="font-bold">Tipping</h2>
          <p className="mt-1 text-sm text-ink/70">Dine personlige kamper og lagret tipping.</p>
        </Link>
        <Link className="card hover:border-grass" href="/app/kamper">
          <h2 className="font-bold">Kamper</h2>
          <p className="mt-1 text-sm text-ink/70">Alle kamper admin har lagt inn.</p>
        </Link>
        <Link className="card hover:border-grass" href="/app/leaderboard">
          <h2 className="font-bold">Leaderboard</h2>
          <p className="mt-1 text-sm text-ink/70">Stillingen i konkurransen.</p>
        </Link>
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number }) {
  return (
    <div className="card">
      <p className="text-sm text-ink/65">{label}</p>
      <p className="mt-1 text-3xl font-bold">{value}</p>
    </div>
  );
}
