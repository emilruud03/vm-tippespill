import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { requireUserProfile } from "@/lib/data";
import { getCompetitionData } from "@/lib/data";

type PageProps = {
  searchParams?: Promise<{ error?: string; ok?: string }>;
};

export default async function ProfilePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
  const participant = data.participants.find((candidate) => candidate.user_id === profile.id);

  return (
    <main className="page-shell grid gap-6">
      <section>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">Profil</p>
        <h1 className="mt-1 text-3xl font-bold">{profile.display_name}</h1>
        <p className="mt-2 text-ink/70">Her styrer du passordet ditt.</p>
      </section>

      {params?.error ? (
        <p className="rounded-md bg-brick/10 px-3 py-2 text-sm text-brick">{params.error}</p>
      ) : null}
      {params?.ok ? (
        <p className="rounded-md bg-grass/10 px-3 py-2 text-sm text-grass">Lagret.</p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card">
          <h2 className="text-xl font-bold">Dine valg</h2>
          <dl className="mt-4 grid gap-3 text-sm">
            <ProfileRow label="Navn" value={profile.display_name} />
            <ProfileRow label="Følgelag" value={participant?.followed_team ?? "Ikke satt"} />
            <ProfileRow label="VM-vinner-tips" value={participant?.champion_prediction ?? "Ikke satt"} />
            <ProfileRow
              label="Hvor langt Norge kommer"
              value={participant?.norway_stage_prediction ?? "Ikke valgt"}
            />
          </dl>
          <p className="mt-4 text-sm text-ink/65">
            Følgelag og VM-vinner kan bare endres av admin når konkurransen er i gang. Hvor langt Norge kommer er låst.
          </p>
        </article>


      </section>

      <section>
        <h2 className="mb-3 text-xl font-bold">Passord</h2>
        <ChangePasswordForm />
      </section>
    </main>
  );
}

function ProfileRow({ label, value }: { label: string; value: string }) {
  return (
    <div>
      <dt className="text-ink/60">{label}</dt>
      <dd className="font-semibold">{value}</dd>
    </div>
  );
}
