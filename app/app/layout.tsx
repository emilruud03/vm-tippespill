import { AppNav } from "@/components/AppNav";
import { requireUserProfile } from "@/lib/data";

export default async function AppLayout({ children }: { children: React.ReactNode }) {
  const { profile } = await requireUserProfile();

  return (
    <>
      <AppNav profile={profile} />
      {children}
    </>
  );
}
