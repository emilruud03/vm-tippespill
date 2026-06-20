import { requireUserProfile } from "@/lib/data";
import type { LeaderboardRow } from "@/lib/types";

export default async function LeaderboardPage() {
  const { supabase } = await requireUserProfile();
  const { data } = await supabase.rpc("get_leaderboard");
  const rows = (data as LeaderboardRow[] | null) ?? [];

  return (
    <main className="page-shell grid gap-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Leaderboard</p>
        <h1 className="mt-1 text-3xl font-bold">Stillingen</h1>
        <p className="mt-2 text-ink/70">Sortering: totalpoeng, deretter riktige Norge-tips.</p>
      </section>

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
                <tr key={row.user_id}>
                  <td className="table-cell font-bold">{row.placement}</td>
                  <td className="table-cell">{row.display_name}</td>
                  <td className="table-cell font-bold">{row.total_points}</td>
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
              <div className="flex items-start justify-between gap-2">
                <div>
                  <p className="text-xs text-ink/65">Plass {row.placement}</p>
                  <h2 className="text-lg font-bold leading-tight">{row.display_name}</h2>
                </div>
                <p className="text-2xl font-bold leading-none">{row.total_points}</p>
              </div>

              <dl className="mt-2 flex flex-wrap gap-1.5 text-xs">
                <MetricPill label="Kamp" value={row.match_points} />
                <MetricPill label="Bonus" value={exactBonusPoints} />
                <MetricPill label="Utfall" value={row.correct_outcomes} />
                <MetricPill label="Norge" value={row.correct_norway_predictions} />
              </dl>
            </article>
          );
        })}
      </section>
    </main>
  );
}

function Metric({ label, value }: { label: string; value: number | string }) {
  return (
    <div>
      <dt className="text-ink/60">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}

function MetricPill({ label, value }: { label: string; value: number | string }) {
  return (
    <div className="inline-flex items-center gap-1 rounded-md bg-ink/5 px-2 py-1">
      <dt className="text-ink/60">{label}</dt>
      <dd className="font-semibold text-ink">{value}</dd>
    </div>
  );
}
