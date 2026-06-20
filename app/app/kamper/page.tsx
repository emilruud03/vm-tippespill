import Link from "next/link";
import clsx from "clsx";
import { formatDateTime, scoreLabel } from "@/lib/format";
import { isNorwayMatch } from "@/lib/rules";
import { StatusBadge } from "@/components/StatusBadge";
import { getCompetitionData, requireUserProfile } from "@/lib/data";

type PageProps = {
  searchParams?: Promise<{ filter?: string }>;
};

const filters = [
  { value: "all", label: "Alle kamper" },
  { value: "mine", label: "Mine tippekamper" },
  { value: "norway", label: "Norge" },
  { value: "follow", label: "Mitt følgelag" },
  { value: "missing", label: "Ikke tippet" },
  { value: "finished", label: "Ferdige kamper" }
];

export default async function MatchesPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const filter = params?.filter ?? "all";
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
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
              </div>
              <div className="flex flex-col gap-2 sm:flex-row lg:flex-col">
                {canPredict ? (
                  <Link className="button" href={`/app/tips#${match.id}`}>
                    Tipp på kampen
                  </Link>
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
