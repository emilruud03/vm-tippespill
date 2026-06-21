import { ChangePasswordForm } from "@/components/ChangePasswordForm";
import { requireUserProfile } from "@/lib/data";
import { getCompetitionData } from "@/lib/data";
import { DetailMetric, PageHeader, SectionHeader } from "@/components/AppUI";

type PageProps = {
  searchParams?: Promise<{ error?: string; ok?: string }>;
};

export default async function ProfilePage({ searchParams }: PageProps) {
  const params = await searchParams;
  const { profile } = await requireUserProfile();
  const data = await getCompetitionData();
  const participant = data.participants.find((candidate) => candidate.user_id === profile.id);

  return (
    <main className="page-shell grid gap-7">
      <PageHeader eyebrow="Profil" title={profile.display_name} description="Her ser du valgene dine og styrer passordet ditt." />

      {params?.error ? (
        <p className="notice-danger">{params.error}</p>
      ) : null}
      {params?.ok ? (
        <p className="notice-success">Lagret.</p>
      ) : null}

      <section className="grid gap-4 md:grid-cols-2">
        <article className="card">
          <h2 className="text-xl font-bold">Dine valg</h2>
          <dl className="mt-4 grid gap-2 text-sm">
            <DetailMetric label="Navn" value={profile.display_name} />
            <DetailMetric label="Følgelag" value={participant?.followed_team ?? "Ikke satt"} />
            <DetailMetric label="VM-vinner-tips" value={participant?.champion_prediction ?? "Ikke satt"} />
            <DetailMetric
              label="Hvor langt Norge kommer"
              value={participant?.norway_stage_prediction ?? "Ikke valgt"}
            />
          </dl>
          <p className="mt-4 text-sm text-ink/65">
            Følgelag og VM-vinner kan bare endres av admin når konkurransen er i gang. Hvor langt Norge kommer er låst.
          </p>
        </article>
      </section>

      <section className="grid gap-3">
        <SectionHeader title="Passord" />
        <ChangePasswordForm />
      </section>
    </main>
  );
}
