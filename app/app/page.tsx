import Link from "next/link";
import { formatDateTime } from "@/lib/format";
import { matchIsEditable, predictionLockAt } from "@/lib/rules";
import { getCompetitionData, pointsForUser, requireUserProfile } from "@/lib/data";
import { InfoPill, MetricTile, PageHeader, SectionHeader } from "@/components/AppUI";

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
  const missingPredictions = Math.max(eligibleMatches.length - userPredictions.length, 0);

  return (
    <main className="page-shell grid gap-7">
      <PageHeader
        eyebrow={`Hei, ${profile.display_name}`}
        title="Velkommen til VM-tipping 2026"
        description={
          participant ? (
            <>
              Følgelag: <strong>{participant.followed_team}</strong>. VM-vinner-tips:{" "}
              <strong>{participant.champion_prediction}</strong>.
            </>
          ) : (
            "Følg statusen din og gå raskt videre til neste tipping."
          )
        }
        action={
          <Link className="button w-full sm:w-auto" href="/app/tips">
            Gå til tipping
          </Link>
        }
      />

      <section className="grid gap-3 sm:grid-cols-2 lg:grid-cols-4">
        <MetricTile label="Poeng" value={points.totalPoints} hint="Totalt så langt" tone="grass" />
        <MetricTile label="Åpen tipping" value={editableMatches.length} hint="Kamper som kan endres" tone="fjord" />
        <MetricTile label="Ikke tippet" value={missingPredictions} hint="Dine gjenstående tips" tone={missingPredictions ? "brick" : "neutral"} />
        <MetricTile label="Tippet på" value={`${userPredictions.length}/${eligibleMatches.length}`} hint="Personlige kamper" />
      </section>

      <section className="card grid gap-4 border-grass/30 bg-white">
        <SectionHeader
          title="Neste kamp du kan tippe på"
          description="Den raskeste veien til neste relevante handling."
          action={
            <Link className="button-secondary w-full sm:w-auto" href="/app/kamper?filter=missing">
              Se manglende
            </Link>
          }
        />
        {nextMatch ? (
          <div className="grid gap-4 rounded-lg border border-line bg-paper/60 p-3 sm:grid-cols-[1fr_auto] sm:items-center sm:p-4">
            <div className="min-w-0">
              <div className="flex flex-wrap gap-2">
                <InfoPill tone={predictedMatchIds.has(nextMatch.id) ? "grass" : "sun"}>
                  {predictedMatchIds.has(nextMatch.id) ? "Tippet" : "Mangler tips"}
                </InfoPill>
                <InfoPill>{nextMatch.stage}</InfoPill>
              </div>
              <p className="mt-3 text-xl font-bold leading-tight">
                {nextMatch.home_team} - {nextMatch.away_team}
              </p>
              <p className="mt-1 text-sm leading-6 text-ink/70">
                {formatDateTime(nextMatch.kickoff_at)} · Låses{" "}
                {formatDateTime(predictionLockAt(new Date(nextMatch.kickoff_at), lockMinutes))}
              </p>
            </div>
            <Link className="button w-full sm:w-auto" href={`/app/tips#${nextMatch.id}`}>
              Tipp kampen
            </Link>
          </div>
        ) : (
          <p className="rounded-lg border border-line bg-paper/60 p-4 text-sm text-ink/70">
            Ingen åpne tippekamper akkurat nå.
          </p>
        )}
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <Link className="card group hover:border-grass" href="/app/tips">
          <p className="text-lg font-bold group-hover:text-grass">Tipping</p>
          <p className="mt-1 text-sm leading-6 text-ink/70">Dine personlige kamper og lagret tipping.</p>
        </Link>
        <Link className="card group hover:border-grass" href="/app/kamper">
          <p className="text-lg font-bold group-hover:text-grass">Kamper</p>
          <p className="mt-1 text-sm leading-6 text-ink/70">Alle kamper admin har lagt inn.</p>
        </Link>
        <Link className="card group hover:border-grass" href="/app/leaderboard">
          <p className="text-lg font-bold group-hover:text-grass">Leaderboard</p>
          <p className="mt-1 text-sm leading-6 text-ink/70">Stillingen i konkurransen.</p>
        </Link>
      </section>

      <section className="grid gap-3 sm:grid-cols-3">
        <MetricTile label="Kamppoeng" value={points.matchPoints} />
        <MetricTile label="Bonuspoeng" value={points.bonusPoints} />
        <MetricTile label="Låst tipping" value={lockedMatches.length} />
      </section>
    </main>
  );
}
