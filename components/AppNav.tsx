"use client";

import Link from "next/link";
import { usePathname } from "next/navigation";
import clsx from "clsx";
import type { ReactNode } from "react";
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
  const pathname = usePathname();
  const primaryLinks =
    profile.role === "admin"
      ? [{ href: "/admin", label: "Admin" }, ...primaryUserLinks]
      : primaryUserLinks;
  const desktopLinks = [...primaryLinks, ...menuLinks];

  return (
    <header className="sticky top-0 z-30 border-b border-line bg-white/95 backdrop-blur">
      <div className="page-shell flex flex-col gap-4 py-3 sm:py-4">
        <div className="flex items-center justify-between gap-3">
          <Link href="/app" className="min-w-0 rounded-md focus:outline-none focus:ring-4 focus:ring-grass/20">
            <p className="text-xs font-semibold uppercase tracking-wide text-grass">VM-tipping 2026</p>
            <p className="truncate text-sm font-medium text-ink/65">{profile.display_name}</p>
          </Link>
        </div>

        <div className="flex items-start justify-between gap-3 sm:hidden">
          <nav className="flex min-w-0 flex-1 gap-2 overflow-x-auto pb-1">
            {primaryLinks.map((link) => (
              <NavLink key={link.href} href={link.href} active={isActivePath(pathname, link.href)} mobile>
                {link.label}
              </NavLink>
            ))}
          </nav>

          <details className="relative shrink-0">
            <summary
              className="button-secondary min-h-10 cursor-pointer list-none px-3 [&::-webkit-details-marker]:hidden"
              aria-label="Åpne meny"
            >
              <span aria-hidden="true" className="inline-flex flex-col gap-1">
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
                <span className="block h-0.5 w-5 bg-current" />
              </span>
            </summary>
            <div className="absolute right-0 z-20 mt-2 w-52 rounded-md border border-line bg-white p-2 shadow-soft">
              <div className="grid gap-1">
                {menuLinks.map((link) => (
                  <NavLink key={link.href} href={link.href} active={isActivePath(pathname, link.href)} menu>
                    {link.label}
                  </NavLink>
                ))}
                <LogoutButton className="min-h-10 w-full px-3" />
              </div>
            </div>
          </details>
        </div>

        <div className="hidden items-center justify-between gap-4 sm:flex">
          <nav className="flex flex-wrap gap-2">
            {desktopLinks.map((link) => (
              <NavLink key={link.href} href={link.href} active={isActivePath(pathname, link.href)}>
                {link.label}
              </NavLink>
            ))}
          </nav>
          <LogoutButton className="min-h-10 px-3" />
        </div>
      </div>
    </header>
  );
}

function NavLink({
  href,
  active,
  mobile,
  menu,
  children
}: {
  href: string;
  active: boolean;
  mobile?: boolean;
  menu?: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      aria-current={active ? "page" : undefined}
      className={clsx(
        "button-secondary min-h-10 px-3",
        mobile && "shrink-0",
        menu && "w-full justify-start",
        active && "border-grass bg-grass/10 text-grass"
      )}
    >
      {children}
    </Link>
  );
}

function isActivePath(pathname: string, href: string) {
  if (href === "/app") {
    return pathname === "/app";
  }

  return pathname === href || pathname.startsWith(`${href}/`);
}
