import Link from "next/link";
import clsx from "clsx";
import type { ReactNode } from "react";

type Tone = "neutral" | "grass" | "fjord" | "sun" | "brick" | "ink";

const toneClasses: Record<Tone, string> = {
  neutral: "bg-ink/5 text-ink/75",
  grass: "bg-grass/10 text-grass",
  fjord: "bg-fjord/10 text-fjord",
  sun: "bg-sun/25 text-ink",
  brick: "bg-brick/10 text-brick",
  ink: "bg-ink text-white"
};

export function PageHeader({
  eyebrow,
  title,
  description,
  action
}: {
  eyebrow: string;
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <section className="grid gap-3 sm:grid-cols-[1fr_auto] sm:items-end">
      <div className="min-w-0">
        <p className="text-sm font-semibold uppercase tracking-wide text-grass">{eyebrow}</p>
        <h1 className="mt-1 text-balance text-3xl font-bold leading-tight sm:text-4xl">{title}</h1>
        {description ? <p className="mt-2 max-w-3xl text-sm leading-6 text-ink/70 sm:text-base">{description}</p> : null}
      </div>
      {action ? <div className="flex sm:justify-end">{action}</div> : null}
    </section>
  );
}

export function SectionHeader({
  title,
  description,
  action
}: {
  title: string;
  description?: ReactNode;
  action?: ReactNode;
}) {
  return (
    <div className="flex flex-col gap-2 sm:flex-row sm:items-end sm:justify-between">
      <div className="min-w-0">
        <h2 className="text-xl font-bold leading-tight sm:text-2xl">{title}</h2>
        {description ? <p className="mt-1 text-sm leading-6 text-ink/70">{description}</p> : null}
      </div>
      {action ? <div className="flex shrink-0">{action}</div> : null}
    </div>
  );
}

export function MetricTile({
  label,
  value,
  hint,
  tone = "neutral"
}: {
  label: string;
  value: number | string;
  hint?: string;
  tone?: Tone;
}) {
  return (
    <div className="card p-3 sm:p-4">
      <p className="text-xs font-semibold uppercase tracking-wide text-ink/55">{label}</p>
      <p className={clsx("mt-2 text-3xl font-bold leading-none", tone === "grass" && "text-grass", tone === "fjord" && "text-fjord", tone === "brick" && "text-brick")}>
        {value}
      </p>
      {hint ? <p className="mt-2 text-xs leading-5 text-ink/65">{hint}</p> : null}
    </div>
  );
}

export function EmptyState({ title, description }: { title: string; description?: string }) {
  return (
    <div className="card border-dashed bg-white/80 text-center">
      <p className="font-semibold">{title}</p>
      {description ? <p className="mt-1 text-sm leading-6 text-ink/65">{description}</p> : null}
    </div>
  );
}

export function FilterChip({
  href,
  active,
  children
}: {
  href: string;
  active: boolean;
  children: ReactNode;
}) {
  return (
    <Link
      href={href}
      className={clsx(
        "inline-flex min-h-10 shrink-0 items-center justify-center rounded-full border px-4 py-2 text-sm font-semibold transition focus:outline-none focus:ring-4 focus:ring-grass/20",
        active
          ? "border-grass bg-grass text-white shadow-soft"
          : "border-line bg-white text-ink hover:border-grass hover:text-grass"
      )}
    >
      {children}
    </Link>
  );
}

export function InfoPill({
  children,
  tone = "neutral",
  className
}: {
  children: ReactNode;
  tone?: Tone;
  className?: string;
}) {
  return (
    <span className={clsx("inline-flex min-h-7 items-center rounded-full px-2.5 py-1 text-xs font-semibold", toneClasses[tone], className)}>
      {children}
    </span>
  );
}

export function DetailMetric({ label, value }: { label: string; value: ReactNode }) {
  return (
    <div className="min-w-0 rounded-md bg-ink/[0.035] px-3 py-2">
      <dt className="text-xs font-medium text-ink/55">{label}</dt>
      <dd className="mt-1 break-words text-sm font-semibold text-ink">{value}</dd>
    </div>
  );
}
