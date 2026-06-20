import type { MatchStatus } from "@/lib/types";

export function formatDateTime(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("nb-NO", {
    weekday: "short",
    day: "2-digit",
    month: "short",
    hour: "2-digit",
    minute: "2-digit"
  }).format(date);
}

export function formatDate(value: string | Date) {
  const date = typeof value === "string" ? new Date(value) : value;

  return new Intl.DateTimeFormat("nb-NO", {
    weekday: "long",
    day: "2-digit",
    month: "long"
  }).format(date);
}

export function statusLabel(status: MatchStatus) {
  const labels: Record<MatchStatus, string> = {
    scheduled: "Åpen",
    locked: "Låst",
    live: "Pågår",
    finished: "Ferdig",
    cancelled: "Avlyst"
  };

  return labels[status];
}

export function scoreLabel(homeScore: number | null, awayScore: number | null) {
  if (homeScore == null || awayScore == null) {
    return "Ikke satt";
  }

  return `${homeScore}-${awayScore}`;
}

export function getIsoDateTimeLocal(value: string) {
  const date = new Date(value);
  const offset = date.getTimezoneOffset();
  const local = new Date(date.getTime() - offset * 60_000);

  return local.toISOString().slice(0, 16);
}
