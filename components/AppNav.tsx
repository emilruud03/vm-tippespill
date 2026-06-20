import Link from "next/link";
import { LogoutButton } from "@/components/LogoutButton";
import type { Profile } from "@/lib/types";

const primaryUserLinks = [
  { href: "/app", label: "Oversikt" },
  { href: "/app/tips", label: "Tipping" },
  { href: "/app/kamper", label: "Kamper" }
];

const menuLinks = [
  { href: "/app/leaderboard", label: "Leaderboard" },
  { href: "/app/deltakere", label: "Deltakere" },
  { href: "/app/profil", label: "Profil" }
];

export function AppNav({ profile }: { profile: Profile }) {
  const primaryLinks =
    profile.role === "admin"
      ? [{ href: "/admin", label: "Admin" }, ...primaryUserLinks]
      : primaryUserLinks;
  const desktopLinks = [...primaryLinks, ...menuLinks];

  return (
    <header className="border-b border-line bg-white/90">
      <div className="page-shell flex flex-col gap-4 py-4">
        <div>
          <p className="text-xs font-semibold uppercase tracking-wide text-grass">VM-tipping 2026</p>
          <p className="text-sm text-ink/65">{profile.display_name}</p>
        </div>

        <div className="flex items-start justify-between gap-2 sm:hidden">
          <nav className="flex flex-wrap gap-2">
            {primaryLinks.map((link) => (
              <Link key={link.href} href={link.href} className="button-secondary min-h-9 px-3">
                {link.label}
              </Link>
            ))}
          </nav>

          <details className="relative">
            <summary
              className="button-secondary min-h-9 cursor-pointer list-none px-3 [&::-webkit-details-marker]:hidden"
              aria-label="Åpne meny"
            >
              <span aria-hidden="true" className="inline-flex flex-col gap-1">
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
              </span>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-44 rounded-md border border-line bg-white p-2 shadow-soft">
              <div className="grid gap-1">
                {menuLinks.map((link) => (
                  <Link key={link.href} href={link.href} className="button-secondary min-h-9 w-full px-3">
                    {link.label}
                  </Link>
                ))}
                <LogoutButton className="min-h-9 w-full px-3" />
              </div>
            </div>
          </details>
        </div>

        <div className="hidden items-center justify-between gap-4 sm:flex">
          <nav className="flex flex-wrap gap-2">
            {desktopLinks.map((link) => (
              <Link key={link.href} href={link.href} className="button-secondary min-h-9 px-3">
                {link.label}
              </Link>
            ))}
          </nav>
          <LogoutButton className="min-h-9 px-3" />
        </div>
      </div>
    </header>
  );
}
