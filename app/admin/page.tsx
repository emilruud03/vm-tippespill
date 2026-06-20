import { AppNav } from "@/components/AppNav";
import {
  adminDeletePredictionAction,
  adminResetPasswordAction,
  adminUpsertPredictionAction,
  createMatchAction,
  deleteMatchAction,
  recalculateScoresAction,
  updateMatchAction,
  updateSettingsAction
} from "@/app/actions/app-actions";
import { formatDateTime, getIsoDateTimeLocal, scoreLabel } from "@/lib/format";
import { getCompetitionData, requireAdminProfile } from "@/lib/data";
import { matchStatuses, norwayStages, worldCupStages, type Match, type Profile } from "@/lib/types";

type PageProps = {
  searchParams?: Promise<{ error?: string; ok?: string }>;
};

export default async function AdminPage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { profile } = await requireAdminProfile();
  const data = await getCompetitionData();
  const userProfiles = data.profiles.filter((candidate) => candidate.role === "user");

  return (
    <>
      <AppNav profile={profile} />
      <main className="page-shell grid gap-8">
        <section className="grid gap-2">
          <p className="text-sm font-semibold uppercase tracking-wide text-grass">Admin</p>
          <h1 className="text-3xl font-bold">Manuell kontroll</h1>
          <p className="text-ink/70">
            Legg inn kamper, sett resultater, koble deltakere og reberegn poeng.
          </p>
        </section>

        {params?.error ? (
          <p className="rounded-md bg-brick/10 px-3 py-2 text-sm text-brick">{params.error}</p>
        ) : null}
        {params?.ok ? (
          <p className="rounded-md bg-grass/10 px-3 py-2 text-sm text-grass">Lagret.</p>
        ) : null}

        <section className="grid gap-4 lg:grid-cols-[1.1fr_0.9fr]">
          <article className="card">
            <h2 className="text-xl font-bold">Innstillinger</h2>
            <form action={updateSettingsAction} className="mt-4 grid gap-3 sm:grid-cols-2">
              <input type="hidden" name="settings_id" value={data.settings?.id ?? ""} />
              <label className="grid gap-1 text-sm font-medium">
                Minutter før kampstart tips låses
                <input
                  className="input"
                  name="prediction_lock_minutes_before_kickoff"
                  type="number"
                  min="0"
                  defaultValue={data.settings?.prediction_lock_minutes_before_kickoff ?? 60}
                  required
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Global låsedato for bonusvalg
                <input
                  className="input"
                  name="global_bonus_lock_at"
                  type="datetime-local"
                  defaultValue={
                    data.settings?.global_bonus_lock_at
                      ? getIsoDateTimeLocal(data.settings.global_bonus_lock_at)
                      : ""
                  }
                />
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Faktisk Norge-sluttstadium
                <select
                  className="input"
                  name="actual_norway_stage"
                  defaultValue={data.settings?.actual_norway_stage ?? ""}
                >
                  <option value="">Ikke satt</option>
                  {norwayStages.map((stage) => (
                    <option key={stage} value={stage}>
                      {stage}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Faktisk VM-vinner
                <input className="input" name="actual_champion_team" defaultValue={data.settings?.actual_champion_team ?? ""} />
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  name="allow_norway_as_follow_team"
                  defaultChecked={Boolean(data.settings?.allow_norway_as_follow_team)}
                />
                Norge kan være følgelag
              </label>
              <label className="flex items-center gap-2 text-sm font-medium">
                <input
                  type="checkbox"
                  name="allow_follow_team_changes"
                  defaultChecked={Boolean(data.settings?.allow_follow_team_changes)}
                />
                Følgelag kan endres
              </label>
              <button className="button justify-self-start sm:col-span-2">Lagre innstillinger</button>
            </form>
          </article>

          <article className="card">
            <h2 className="text-xl font-bold">Poeng</h2>
            <p className="mt-2 text-sm text-ink/70">
              Beregner alle ferdige kamper og bonuspoeng basert på faktiske verdier i innstillingene.
            </p>
            <form action={recalculateScoresAction} className="mt-4">
              <button className="button">Reberegn poeng</button>
            </form>
          </article>
        </section>

        <section className="card">
          <h2 className="text-xl font-bold">Opprett ny kamp</h2>
          <form action={createMatchAction} className="mt-4 grid gap-4">
            <MatchFields userProfiles={userProfiles} />
            <button className="button justify-self-start">Opprett kamp</button>
          </form>
        </section>

        <section className="grid gap-4">
          <h2 className="text-2xl font-bold">Kamper</h2>
          {data.matches.length === 0 ? <p className="card text-ink/70">Ingen kamper er lagt inn ennå.</p> : null}
          {data.matches.map((match) => {
            const links = data.matchParticipants.filter((link) => link.match_id === match.id);
            const manualUserIds = links
              .filter((link) => link.reason === "manual")
              .map((link) => link.user_id);
            const automaticLinks = links.filter((link) => link.reason !== "manual");
            const predictions = data.predictions.filter((prediction) => prediction.match_id === match.id);

            return (
              <article key={match.id} className="card grid gap-4">
                <div className="flex flex-col gap-2 sm:flex-row sm:items-start sm:justify-between">
                  <div>
                    <h3 className="text-xl font-bold">
                      {match.home_team} - {match.away_team}
                    </h3>
                    <p className="text-sm text-ink/70">
                      {formatDateTime(match.kickoff_at)} · {match.stage} · Resultat{" "}
                      {scoreLabel(match.home_score, match.away_score)}
                    </p>
                  </div>
                  <form action={deleteMatchAction}>
                    <input type="hidden" name="match_id" value={match.id} />
                    <button className="button-danger">Slett</button>
                  </form>
                </div>

                <div className="rounded-md bg-ink/5 p-3 text-sm">
                  <p className="font-semibold">Automatisk koblet:</p>
                  <p className="mt-1 text-ink/70">
                    {automaticLinks.length
                      ? automaticLinks
                          .map((link) => {
                            const linkedProfile = userProfiles.find((candidate) => candidate.id === link.user_id);
                            return `${linkedProfile?.display_name ?? "Ukjent"} (${link.reason === "norway" ? "Norge" : "følgelag"})`;
                          })
                          .join(", ")
                      : "Ingen automatiske koblinger"}
                  </p>
                  <p className="mt-2 font-semibold">Tipsstatus:</p>
                  <p className="mt-1 text-ink/70">
                    {predictions.length} har tippet, {Math.max(links.length - predictions.length, 0)} mangler.
                  </p>
                </div>

                <form action={updateMatchAction} className="grid gap-4">
                  <input type="hidden" name="match_id" value={match.id} />
                  <MatchFields match={match} userProfiles={userProfiles} manualUserIds={manualUserIds} />
                  <button className="button justify-self-start">Lagre kamp</button>
                </form>
              </article>
            );
          })}
        </section>

        <section className="grid gap-4 lg:grid-cols-2">
          <article className="card">
            <h2 className="text-xl font-bold">Endre deltakerpassord</h2>
            <form action={adminResetPasswordAction} className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm font-medium">
                Deltaker
                <select className="input" name="user_id" required>
                  {userProfiles.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.display_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Nytt passord
                <input className="input" name="password" type="password" minLength={6} required />
              </label>
              <button className="button justify-self-start">Endre passord</button>
            </form>
          </article>

          <article className="card">
            <h2 className="text-xl font-bold">Legg inn eller endre tips</h2>
            <form action={adminUpsertPredictionAction} className="mt-4 grid gap-3">
              <label className="grid gap-1 text-sm font-medium">
                Deltaker
                <select className="input" name="user_id" required>
                  {userProfiles.map((candidate) => (
                    <option key={candidate.id} value={candidate.id}>
                      {candidate.display_name}
                    </option>
                  ))}
                </select>
              </label>
              <label className="grid gap-1 text-sm font-medium">
                Kamp
                <select className="input" name="match_id" required>
                  {data.matches.map((match) => (
                    <option key={match.id} value={match.id}>
                      {match.home_team} - {match.away_team}, {formatDateTime(match.kickoff_at)}
                    </option>
                  ))}
                </select>
              </label>
              <div className="grid grid-cols-2 gap-3">
                <label className="grid gap-1 text-sm font-medium">
                  Hjemmemål
                  <input className="input" name="predicted_home_score" type="number" min="0" required />
                </label>
                <label className="grid gap-1 text-sm font-medium">
                  Bortemål
                  <input className="input" name="predicted_away_score" type="number" min="0" required />
                </label>
              </div>
              <label className="grid gap-1 text-sm font-medium">
                Lag videre, valgfritt
                <input className="input" name="predicted_advancing_team" />
              </label>
              <button className="button justify-self-start">Lagre tips</button>
            </form>
          </article>
        </section>

        <section className="grid gap-3">
          <h2 className="text-2xl font-bold">Eksisterende tips</h2>
          {data.predictions.length === 0 ? <p className="card text-ink/70">Ingen tips er lagret ennå.</p> : null}
          <div className="grid gap-2">
            {data.predictions.map((prediction) => {
              const predictionProfile = userProfiles.find((candidate) => candidate.id === prediction.user_id);
              const match = data.matches.find((candidate) => candidate.id === prediction.match_id);

              return (
                <div
                  key={prediction.id}
                  className="flex flex-col gap-2 rounded-lg border border-line bg-white p-3 sm:flex-row sm:items-center sm:justify-between"
                >
                  <p className="text-sm">
                    <strong>{predictionProfile?.display_name ?? "Ukjent"}</strong>:{" "}
                    {match ? `${match.home_team} ${prediction.predicted_home_score}-${prediction.predicted_away_score} ${match.away_team}` : "Ukjent kamp"}
                    {prediction.predicted_advancing_team ? `, ${prediction.predicted_advancing_team} videre` : ""}
                  </p>
                  <form action={adminDeletePredictionAction}>
                    <input type="hidden" name="prediction_id" value={prediction.id} />
                    <button className="button-danger min-h-9 px-3">Slett tips</button>
                  </form>
                </div>
              );
            })}
          </div>
        </section>
      </main>
    </>
  );
}

function MatchFields({
  match,
  userProfiles,
  manualUserIds = []
}: {
  match?: Match;
  userProfiles: Profile[];
  manualUserIds?: string[];
}) {
  return (
    <div className="grid gap-4">
      <div className="grid gap-3 sm:grid-cols-2 lg:grid-cols-3">
        <label className="grid gap-1 text-sm font-medium">
          Hjemmelag
          <input className="input" name="home_team" defaultValue={match?.home_team ?? ""} required />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Bortelag
          <input className="input" name="away_team" defaultValue={match?.away_team ?? ""} required />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Dato/tid
          <input
            className="input"
            name="kickoff_at"
            type="datetime-local"
            defaultValue={match ? getIsoDateTimeLocal(match.kickoff_at) : ""}
            required
          />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Fase
          <select className="input" name="stage" defaultValue={match?.stage ?? "Gruppespill"} required>
            {worldCupStages.map((stage) => (
              <option key={stage} value={stage}>
                {stage}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Gruppe
          <input className="input" name="group_name" defaultValue={match?.group_name ?? ""} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Status
          <select className="input" name="status" defaultValue={match?.status ?? "scheduled"} required>
            {matchStatuses.map((status) => (
              <option key={status.value} value={status.value}>
                {status.label}
              </option>
            ))}
          </select>
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Hjemmemål
          <input className="input" name="home_score" type="number" min="0" defaultValue={match?.home_score ?? ""} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Bortemål
          <input className="input" name="away_score" type="number" min="0" defaultValue={match?.away_score ?? ""} />
        </label>
        <label className="grid gap-1 text-sm font-medium">
          Lag videre
          <input className="input" name="advancing_team" defaultValue={match?.advancing_team ?? ""} />
        </label>
      </div>

      <label className="grid gap-1 text-sm font-medium">
        Notat
        <textarea className="input min-h-24" name="notes" defaultValue={match?.notes ?? ""} />
      </label>

      <fieldset className="grid gap-2">
        <legend className="text-sm font-semibold">Manuell kobling</legend>
        <div className="flex flex-wrap gap-3">
          {userProfiles.map((candidate) => (
            <label key={candidate.id} className="flex items-center gap-2 rounded-md border border-line px-3 py-2 text-sm">
              <input
                type="checkbox"
                name="manual_user_ids"
                value={candidate.id}
                defaultChecked={manualUserIds.includes(candidate.id)}
              />
              {candidate.display_name}
            </label>
          ))}
        </div>
      </fieldset>
    </div>
  );
}
