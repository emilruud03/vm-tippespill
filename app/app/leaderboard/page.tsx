import clsx from "clsx";
import { requireUserProfile } from "@/lib/data";
import type { LeaderboardRow } from "@/lib/types";
import { DetailMetric, EmptyState, InfoPill, PageHeader } from "@/components/AppUI";

export default async function LeaderboardPage() {
  const { supabase, profile } = await requireUserProfile();
  const { data } = await supabase.rpc("get_leaderboard");
  const rows = (data as LeaderboardRow[] | null) ?? [];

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
          </details>
        ))}
      </section>
    </main>
  );
}
