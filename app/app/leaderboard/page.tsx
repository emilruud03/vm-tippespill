import { requireUserProfile } from "@/lib/data";
import type { LeaderboardRow } from "@/lib/types";
import { DetailMetric, EmptyState, InfoPill, PageHeader } from "@/components/AppUI";

export default async function LeaderboardPage() {
  const { supabase } = await requireUserProfile();
  const { data } = await supabase.rpc("get_leaderboard");
  const rows = (data as LeaderboardRow[] | null) ?? [];

  return (
    <main className="page-shell grid gap-7">
      <PageHeader
        eyebrow="Leaderboard"
        title="Stillingen"
        description="Sortering: totalpoeng, deretter riktige Norge-tips."
      />

      {rows.length === 0 ? (
        <EmptyState title="Ingen poeng ennå" description="Stillingen vises her når poeng er beregnet." />
      ) : null}

      <section className="hidden overflow-hidden rounded-lg border border-line bg-white shadow-soft md:block">
        <table className="w-full border-collapse">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-3">Plass</th>
              <th className="px-3 py-3">Navn</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Kamp</th>
              <th className="px-3 py-3">Bonus (eksakt)</th>
              <th className="px-3 py-3">Utfall</th>
              <th className="px-3 py-3">Norge-tips</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => {
              const exactBonusPoints = Math.max(0, row.match_points - row.correct_outcomes);

              return (
                <tr key={row.user_id} className="hover:bg-grass/[0.035]">
                  <td className="table-cell font-bold">{row.placement}</td>
                  <td className="table-cell font-semibold">{row.display_name}</td>
                  <td className="table-cell text-lg font-bold text-grass">{row.total_points}</td>
                  <td className="table-cell">{row.match_points}</td>
                  <td className="table-cell">{exactBonusPoints}</td>
                  <td className="table-cell">{row.correct_outcomes}</td>
                  <td className="table-cell">{row.correct_norway_predictions}</td>
                </tr>
              );
            })}
          </tbody>
        </table>
      </section>

      <section className="grid gap-2 md:hidden">
        {rows.map((row) => {
          const exactBonusPoints = Math.max(0, row.match_points - row.correct_outcomes);

          return (
            <article key={row.user_id} className="card p-3">
              <div className="flex items-start justify-between gap-3">
                <div className="min-w-0">
                  <InfoPill tone={row.placement === 1 ? "sun" : "neutral"}>Plass {row.placement}</InfoPill>
                  <h2 className="mt-2 break-words text-lg font-bold leading-tight">{row.display_name}</h2>
                </div>
                <div className="shrink-0 text-right">
                  <p className="text-3xl font-bold leading-none text-grass">{row.total_points}</p>
                  <p className="mt-1 text-xs text-ink/55">poeng</p>
                </div>
              </div>

              <dl className="mt-3 grid grid-cols-2 gap-2 text-xs">
                <DetailMetric label="Kamp" value={row.match_points} />
                <DetailMetric label="Bonus" value={exactBonusPoints} />
                <DetailMetric label="Utfall" value={row.correct_outcomes} />
                <DetailMetric label="Norge" value={row.correct_norway_predictions} />
              </dl>
            </article>
          );
        })}
      </section>
    </main>
  );
}
