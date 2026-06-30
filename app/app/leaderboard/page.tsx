import clsx from "clsx";
import { getCompetitionData, requireUserProfile } from "@/lib/data";
import { scoreLabel } from "@/lib/format";
import { createServiceRoleClient } from "@/lib/supabase/admin";
import type { LeaderboardRow } from "@/lib/types";
import { DetailMetric, EmptyState, InfoPill, PageHeader } from "@/components/AppUI";

export default async function LeaderboardPage() {
  const { supabase, profile } = await requireUserProfile();
  const { data } = await supabase.rpc("get_leaderboard");
  const rows = (data as LeaderboardRow[] | null) ?? [];
  const competition = await getCompetitionData();
  const matchById = new Map(competition.matches.map((match) => [match.id, match]));

  const serviceRole = createServiceRoleClient();
  const scoredMatchIds = [...new Set(competition.predictionScores.map((score) => score.match_id))];
  const { data: allPredictions } = scoredMatchIds.length
    ? await serviceRole
        .from("predictions")
        .select(
          "match_id,user_id,predicted_home_score,predicted_away_score,predicted_advancing_team"
        )
        .in("match_id", scoredMatchIds)
    : { data: [] };
  const predictionByKey = new Map(
    (allPredictions ?? []).map((prediction) => [
      `${prediction.match_id}:${prediction.user_id}`,
      prediction
    ])
  );
  const historyByUser = new Map<string, typeof competition.predictionScores>();

  for (const score of competition.predictionScores) {
    const existing = historyByUser.get(score.user_id) ?? [];
    existing.push(score);
    historyByUser.set(score.user_id, existing);
  }

  for (const [userId, scores] of historyByUser.entries()) {
    historyByUser.set(
      userId,
      [...scores].sort((a, b) => {
        const kickoffA = matchById.get(a.match_id)?.kickoff_at ?? "";
        const kickoffB = matchById.get(b.match_id)?.kickoff_at ?? "";
        return kickoffB.localeCompare(kickoffA);
      })
    );
  }

  return (
    <main className="page-shell grid gap-4 sm:gap-7">
      <PageHeader
        eyebrow="Leaderboard"
        title="Stillingen"
        description="Sortering: totalpoeng, deretter riktige Norge-tips."
      />

      {rows.length === 0 ? (
        <EmptyState title="Ingen poeng ennå" description="Stillingen vises her når poeng er beregnet." />
      ) : null}

      <section className="grid gap-1.5 sm:gap-2">
        {rows.map((row) => (
          <details
            key={row.user_id}
            className={clsx(
              "card group overflow-hidden p-0",
              row.user_id === profile.id && "border-grass bg-grass/[0.035]"
            )}
          >
            <summary className="grid cursor-pointer list-none grid-cols-[1fr_auto] items-center gap-3 px-3 py-2.5 focus:outline-none focus:ring-4 focus:ring-grass/20 sm:px-4 sm:py-3 [&::-webkit-details-marker]:hidden">
              <div className="min-w-0 flex items-center gap-2">
                <InfoPill tone={row.placement === 1 ? "sun" : row.user_id === profile.id ? "grass" : "neutral"} className="shrink-0">
                  #{row.placement}
                </InfoPill>
                <h2 className="truncate text-lg font-bold leading-tight sm:text-xl">{row.display_name}</h2>
              </div>
              <div className="shrink-0 text-right">
                <span className="text-[11px] font-medium uppercase tracking-wide text-ink/45">Total</span>
                <span className="text-2xl font-bold leading-none text-grass sm:text-3xl">{row.total_points}</span>
              </div>
            </summary>

            <dl className="grid grid-cols-2 gap-2 border-t border-line p-2.5 text-xs sm:grid-cols-4 sm:p-3">
              <DetailMetric label="Kamppoeng" value={row.match_points} />
              <DetailMetric label="Eksakt" value={row.exact_scores} />
              <DetailMetric label="Riktig utfall" value={row.correct_outcomes} />
              <DetailMetric label="Norge riktig" value={row.correct_norway_predictions} />
              <DetailMetric label="Bonuspoeng" value={row.bonus_points} />
              <DetailMetric label="Følgelag" value={row.followed_team} />
              <DetailMetric label="VM-vinner" value={row.champion_prediction} />
            </dl>

            <div className="border-t border-line p-2.5 sm:p-3">
              <p className="mb-2 text-[11px] font-semibold uppercase tracking-wide text-ink/45">
                Kamphistorikk
              </p>
              {(() => {
                const history = historyByUser.get(row.user_id) ?? [];

                if (history.length === 0) {
                  return <p className="text-xs text-ink/60">Ingen beregnede kamper ennå.</p>;
                }

                return (
                  <ul className="grid gap-1">
                    {history.map((score) => {
                      const match = matchById.get(score.match_id);
                      const prediction = predictionByKey.get(`${score.match_id}:${score.user_id}`);

                      if (!match) {
                        return null;
                      }

                      const tip = prediction
                        ? `${prediction.predicted_home_score}-${prediction.predicted_away_score}${
                            prediction.predicted_advancing_team
                              ? `, ${prediction.predicted_advancing_team} videre`
                              : ""
                          }`
                        : "Ikke tippet";

                      return (
                        <li
                          key={score.id}
                          className="grid grid-cols-[1fr_auto] items-center gap-2 rounded-md bg-ink/[0.03] px-2.5 py-2 text-xs"
                        >
                          <div className="min-w-0">
                            <p className="truncate font-semibold">
                              {match.home_team} - {match.away_team}
                            </p>
                            <p className="mt-0.5 text-ink/60">
                              Resultat {scoreLabel(match.home_score, match.away_score)} · Tips {tip}
                            </p>
                          </div>
                          <span
                            className={clsx(
                              "shrink-0 rounded-full px-2 py-0.5 text-xs font-bold",
                              score.points > 0 ? "bg-grass/10 text-grass" : "bg-ink/10 text-ink/55"
                            )}
                          >
                            {score.points} p
                          </span>
                        </li>
                      );
                    })}
                  </ul>
                );
              })()}
            </div>
          </details>
        ))}
      </section>
    </main>
  );
}
