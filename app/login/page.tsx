import { redirect } from "next/navigation";
import { LoginForm } from "@/components/LoginForm";
import { getCurrentContext } from "@/lib/data";

export default async function LoginPage() {
  const context = await getCurrentContext();

  if (context?.profile.role === "admin") {
    redirect("/admin");
  }

  if (context?.profile.role === "user") {
    redirect("/app");
  }

  return (
    <main className="page-shell flex min-h-screen max-w-md flex-col justify-center gap-6">
      <div>
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">VM-tipping 2026</p>
        <h1 className="mt-2 text-3xl font-bold">Logg inn</h1>
        <p className="mt-2 text-sm text-ink/70">Velg navnet ditt og skriv passordet du har fått.</p>
      </div>
      <LoginForm />
    </main>
  );
}
