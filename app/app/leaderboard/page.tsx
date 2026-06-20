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
        <p className="mt-2 text-ink/70">
          Sortering: totalpoeng, deretter riktige Norge-tips. Like resultater gir delt plassering.
        </p>
      </section>

      <section className="hidden overflow-hidden rounded-lg border border-line bg-white shadow-soft md:block">
        <table className="w-full border-collapse">
          <thead className="table-head">
            <tr>
              <th className="px-3 py-3">Plass</th>
              <th className="px-3 py-3">Navn</th>
              <th className="px-3 py-3">Total</th>
              <th className="px-3 py-3">Kamp</th>
              <th className="px-3 py-3">Bonus</th>
              <th className="px-3 py-3">Eksakte</th>
              <th className="px-3 py-3">Utfall</th>
              <th className="px-3 py-3">Norge</th>
              <th className="px-3 py-3">Følgelag</th>
              <th className="px-3 py-3">VM-vinner</th>
            </tr>
          </thead>
          <tbody>
            {rows.map((row) => (
              <tr key={row.user_id}>
                <td className="table-cell font-bold">{row.placement}</td>
                <td className="table-cell">{row.display_name}</td>
                <td className="table-cell font-bold">{row.total_points}</td>
                <td className="table-cell">{row.match_points}</td>
                <td className="table-cell">{row.bonus_points}</td>
                <td className="table-cell">{row.exact_scores}</td>
                <td className="table-cell">{row.correct_outcomes}</td>
                <td className="table-cell">{row.correct_norway_predictions}</td>
                <td className="table-cell">{row.followed_team}</td>
                <td className="table-cell">{row.champion_prediction}</td>
              </tr>
            ))}
          </tbody>
        </table>
      </section>

      <section className="grid gap-3 md:hidden">
        {rows.map((row) => (
          <article key={row.user_id} className="card">
            <div className="flex items-start justify-between gap-3">
              <div>
                <p className="text-sm text-ink/65">Plass {row.placement}</p>
                <h2 className="text-xl font-bold">{row.display_name}</h2>
              </div>
              <p className="text-3xl font-bold">{row.total_points}</p>
            </div>
            <dl className="mt-4 grid grid-cols-2 gap-3 text-sm">
              <Metric label="Kamppoeng" value={row.match_points} />
              <Metric label="Bonuspoeng" value={row.bonus_points} />
              <Metric label="Eksakte treff" value={row.exact_scores} />
              <Metric label="Riktige utfall" value={row.correct_outcomes} />
              <Metric label="Norge-tips" value={row.correct_norway_predictions} />
              <Metric label="Følgelag" value={row.followed_team} />
              <Metric label="VM-vinner" value={row.champion_prediction} />
            </dl>
          </article>
        ))}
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
