import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import type { Profile } from "@/lib/types";

const userLinks = [
  { href: "/app", label: "Oversikt" },
  { href: "/app/tips", label: "Tips" },
  { href: "/app/kamper", label: "Kamper" },
  { href: "/app/leaderboard", label: "Leaderboard" },
  { href: "/app/deltakere", label: "Deltakere" },
  { href: "/app/profil", label: "Profil" }
];

export function AppNav({ profile }: { profile: Profile }) {
  const links =
    profile.role === "admin" ? [{ href: "/admin", label: "Admin" }, ...userLinks] : userLinks;

  return (
    <header className="border-b border-line bg-white/90">
      <div className="page-shell flex flex-col gap-4 py-4 sm:flex-row sm:items-center sm:justify-between">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-grass">VM-tipping 2026</p>
          <p className="text-sm text-ink/65">{profile.display_name}</p>
        </div>
        <nav className="flex flex-wrap gap-2">
          {links.map((link) => (
            <Link key={link.href} href={link.href} className="button-secondary min-h-9 px-3">
              {link.label}
            </Link>
          ))}
          <LogoutButton />
        </nav>
      </div>
    </header>
  );
}
